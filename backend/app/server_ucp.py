# ==================== START: ./server_ucp.py ====================
# server_ucp.py
import os
import uvicorn
import uuid
import json 
from datetime import datetime
from typing import Optional

# FastUCP and FastAPI Components
from fastucp import FastUCP, CheckoutBuilder
from fastucp.types import CheckoutCreateRequest, CheckoutUpdateRequest, CheckoutResponse 
from fastapi import Depends, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from dotenv import load_dotenv
from web3 import Web3

# --- OLD IMPORTS ---
from database import get_db, engine, Base
from models import Product, Order, User, CheckoutSession 
from routers import auth, product, order, agent 

# Create DB Tables
Base.metadata.create_all(bind=engine)

load_dotenv()

# --- 1. SETTINGS ---
RPC_URL = os.getenv("RPC_URL", "https://ethereum-sepolia.publicnode.com")
CONTRACT_ADDRESS = "0xDf124B4545f24Dcb5dD2e0fC634F03c5c359CC38" 

w3 = Web3(Web3.HTTPProvider(RPC_URL))

app = FastUCP(
    title="UCP Crypto Store",
    base_url="http://127.0.0.1:8000",
    version="2026-01-20",
    enable_mcp="true"
)

# --- 2. MIDDLEWARE ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

app.include_router(auth.router)
app.include_router(product.router)
app.include_router(order.router)
app.include_router(agent.router)

# --- 3. ENDPOINTS ---

@app.checkout("/checkout-sessions")
def create_session(payload: CheckoutCreateRequest, db: Session = Depends(get_db)):
    print(f"🛒 DB Based Cart Request: {payload.model_dump()}")
    
    session_id = str(uuid.uuid4())
    builder = CheckoutBuilder(app, session_id=session_id)
    
    # Add products
    for line_item in payload.line_items:
        product_id = int(line_item.item.id)
        db_product = db.query(Product).filter(Product.id == product_id).first()
        
        if db_product:
            price_in_micros = int(db_product.price_eth * 1_000_000)
            builder.add_item(
                item_id=str(db_product.id),
                title=db_product.name,
                price=price_in_micros,
                quantity=line_item.quantity,
                img_url=db_product.image_url,
                description=db_product.description
            )

    if payload.buyer:
        builder.set_buyer(payload.buyer)
    
    # Build Response
    response_obj = builder.build()
    
    # --- SAVE TO DB ---
    db_session = CheckoutSession(
        id=session_id,
        session_data=response_obj.model_dump_json() 
    )
    db.add(db_session)
    db.commit()
    
    return response_obj

@app.update_checkout("/checkout-sessions/{id}")
def update_session(id: str, payload: CheckoutUpdateRequest, db: Session = Depends(get_db)):
    # 1. Find session
    db_session = db.query(CheckoutSession).filter(CheckoutSession.id == id).first()
    
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found in DB")

    # 2. Parse JSON
    stored_data = json.loads(db_session.session_data)
    
    # 3. Restart Builder
    builder = CheckoutBuilder(app, session_id=id)

    # Re-add items
    for item in stored_data.get('line_items', []):
        builder.add_item(
            item_id=item['item']['id'],
            title=item['item']['title'],
            price=item['item']['price'],
            quantity=item['quantity'],
            img_url=item['item'].get('image_url') 
        )

    # 4. Updates (Shipping, Address)
    if payload.buyer:
        builder.set_buyer(payload.buyer)
        if payload.buyer.email:
            builder.add_shipping_option(
                id="shipping_std", 
                title="Standard Shipping", 
                amount=0.0, 
                description="3-5 Business Days"
            )
            builder.select_shipping_option("shipping_std")
        else:
            builder.add_error("missing", "$.buyer.email", "Email address is required.")

    # 5. Build new object
    response_obj = builder.build()
    
    # 6. Update DB
    db_session.session_data = response_obj.model_dump_json()
    db.commit()
    
    return response_obj

@app.complete_checkout("/checkout-sessions/{id}/complete")
def complete_session(id: str, payload: dict, db: Session = Depends(get_db)):
    # 1. Fetch from DB
    db_session = db.query(CheckoutSession).filter(CheckoutSession.id == id).first()
    if not db_session:
        raise HTTPException(status_code=404, detail="Session not found.")
    
    # Parse JSON
    checkout_data = json.loads(db_session.session_data)
    
    # 2. Capture TX Hash
    tx_hash = None
    try:
        instruments = payload.get("payment", {}).get("instruments", [])
        if instruments:
            tx_hash = instruments[0].get("credential", {}).get("token")
    except Exception as e:
        print(f"Payment parse error: {e}")

    if not tx_hash:
        tx_hash = "0x_MANUAL_" + str(uuid.uuid4())

    # 3. Create Order Record
    buyer_email = checkout_data['buyer']['email']
    buyer = db.query(User).filter(User.email == buyer_email).first()
    buyer_id = buyer.id if buyer else 1 

    # Get first item
    first_item = checkout_data['line_items'][0]['item']
    first_item_id = int(first_item['id'])
    
    product = db.query(Product).filter(Product.id == first_item_id).first()
    seller_id = product.seller_id if product else 1
    
    total_qty = checkout_data['line_items'][0]['quantity']
    real_total_eth = product.price_eth * total_qty

    new_order_id = f"order_{int(datetime.now().timestamp())}"

    new_order = Order(
        id=new_order_id,
        ucp_session_id=id,
        buyer_id=buyer_id,
        seller_id=seller_id,
        product_json=first_item['title'],
        total_price_eth=real_total_eth,
        status="paid_locked",
        tx_hash=tx_hash
    )
    
    db.add(new_order)
    
    # Optional: Delete session data after completion
    # db.delete(db_session) 
    
    db.commit()
    
    print(f"✅ Order Created (DB Supported): {new_order_id}")

    return {
        "ucp": {"version": "2026-01-20", "capabilities": []},
        "id": new_order_id,
        "checkout_id": id,
        "permalink_url": f"http://127.0.0.1:8000/orders/{new_order_id}", 
        "status": "confirmed",
        "line_items": [],
        "totals": checkout_data['totals'], 
        "fulfillment": {
            "expectations": [],
            "events": []
        }
    }

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
# ==================== END: ./server_ucp.py ====================