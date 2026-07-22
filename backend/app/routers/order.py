# ==================== START: ./routers/order.py ====================
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
import database, models, schemas
from utils import security
from web3 import Web3
import json
import os
import random
import time
from dotenv import load_dotenv

load_dotenv()

RPC_URL = os.getenv("RPC_URL", "https://ethereum-sepolia.publicnode.com")
PRIVATE_KEY = os.getenv("PRIVATE_KEY")
CONTRACT_ADDRESS = "0xDf124B4545f24Dcb5dD2e0fC634F03c5c359CC38" 

# Minimal ABI for Release Function
CONTRACT_ABI_RELEASE = [
    {
        "inputs": [{"internalType": "string", "name": "orderId", "type": "string"}],
        "name": "releaseFunds",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    {
        "inputs": [{"internalType": "string", "name": "orderId", "type": "string"}],
        "name": "refundOrder",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    }
]

w3 = Web3(Web3.HTTPProvider(RPC_URL))
contract = w3.eth.contract(address=CONTRACT_ADDRESS, abi=CONTRACT_ABI_RELEASE)

router = APIRouter(prefix="/orders", tags=["Orders"])

# --- HELPER: Which ID to use? ---
def get_blockchain_id(order):
    """
    Finds which ID locked the funds.
    Priority is ucp_session_id (UUID) because frontend uses it.
    """
    if order.ucp_session_id:
        return order.ucp_session_id
    return order.id

# ----------------------------------------------------

class OrderVerifyRequest(BaseModel):
    order_id: str
    product_id: int
    tx_hash: str
    amount: float

@router.post("/verify")
def verify_order(
    req: OrderVerifyRequest, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    product = db.query(models.Product).filter(models.Product.id == req.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    new_order = models.Order(
        id=req.order_id,
        buyer_id=current_user.id,
        seller_id=product.seller_id,
        product_json=product.name,
        total_price_eth=req.amount,
        status="paid_locked",
        tx_hash=req.tx_hash
    )
    
    db.add(new_order)
    db.commit()
    return {"status": "Order Created", "order_id": req.order_id}


# --- 1. SELLER: MANUAL FULFILL (Triggers Blockchain) ---
@router.post("/{order_id}/fulfill")
def fulfill_order(
    order_id: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    if order.seller_id != current_user.id:
        raise HTTPException(status_code=403, detail="You are not the seller of this order")
        
    if order.status == "shipped_released":
        raise HTTPException(status_code=400, detail="Order already completed")

    # Correct logic: Select correct blockchain ID
    blockchain_id_to_use = get_blockchain_id(order)

    try:
        print(f"⛓️ Blockchain Release Initiated. ID used: {blockchain_id_to_use}")
        
        account = w3.eth.account.from_key(PRIVATE_KEY)
        my_address = account.address
        
        tx = contract.functions.releaseFunds(blockchain_id_to_use).build_transaction({
            'from': my_address,
            'nonce': w3.eth.get_transaction_count(my_address),
            'gas': 200000,
            'gasPrice': w3.eth.gas_price
        })
        
        signed_tx = w3.eth.account.sign_transaction(tx, private_key=PRIVATE_KEY)
        
        if hasattr(signed_tx, "rawTransaction"):
            raw_tx = signed_tx.rawTransaction
        else:
            raw_tx = signed_tx.raw_transaction

        tx_hash = w3.eth.send_raw_transaction(raw_tx)
        
        print(f"✅ TX Hash: {w3.to_hex(tx_hash)}")
        
        order.status = "shipped_released"
        db.commit()
        
        return {"status": "Funds Released", "tx_hash": w3.to_hex(tx_hash)}

    except Exception as e:
        print(f"Blockchain Error: {e}")
        error_msg = str(e)
        if "revert" in error_msg.lower():
            error_msg += " (ID likely not found in blockchain or balance is 0)"
        raise HTTPException(status_code=500, detail=error_msg)


# --- 2. SELLER: "ITEM SHIPPED" (DB Only) ---
@router.post("/{order_id}/ship")
def mark_as_shipped(
    order_id: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order: raise HTTPException(status_code=404, detail="Order not found")
    
    if order.seller_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    if order.status != "paid_locked":
        raise HTTPException(status_code=400, detail="Order status not valid for shipping")

    order.status = "shipped_pending_confirmation"
    db.commit()
    
    return {"status": "Order Shipped"}


# --- 3. BUYER: "CONFIRM RECEIPT" (Triggers Blockchain Release) ---
@router.post("/{order_id}/confirm-receipt")
def confirm_receipt(
    order_id: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order: raise HTTPException(status_code=404, detail="Order not found")
    
    if order.buyer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the buyer can confirm receipt")
    
    if order.status != "shipped_pending_confirmation":
        raise HTTPException(status_code=400, detail="Seller has not shipped the item yet")
    
    blockchain_id_to_use = get_blockchain_id(order)

    print(f"💰 Buyer confirmed. Release ID: {blockchain_id_to_use}")

    try:
        account = w3.eth.account.from_key(PRIVATE_KEY)
        my_address = account.address
        
        tx = contract.functions.releaseFunds(blockchain_id_to_use).build_transaction({
            'from': my_address,
            'nonce': w3.eth.get_transaction_count(my_address),
            'gas': 200000,
            'gasPrice': w3.eth.gas_price
        })
        
        signed_tx = w3.eth.account.sign_transaction(tx, private_key=PRIVATE_KEY)
        
        if hasattr(signed_tx, "rawTransaction"):
            raw_tx = signed_tx.rawTransaction
        else:
            raw_tx = signed_tx.raw_transaction
        
        tx_hash = w3.eth.send_raw_transaction(raw_tx)
        
        order.status = "completed"
        db.commit()
        
        return {"status": "Funds Released", "tx_hash": w3.to_hex(tx_hash)}

    except Exception as e:
        print(f"Blockchain Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/my-purchases")
def get_my_purchases(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    if current_user.role != "buyer":
        raise HTTPException(status_code=403, detail="Not a buyer")
    return db.query(models.Order).filter(models.Order.buyer_id == current_user.id).all()

@router.get("/my-sales")
def get_my_sales(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    if current_user.role != "seller":
        raise HTTPException(status_code=403, detail="Not a seller")
    return db.query(models.Order).filter(models.Order.seller_id == current_user.id).all()


# --- ORACLE TRIGGER ---
@router.post("/{order_id}/check-tracking-oracle")
def check_tracking_oracle(
    order_id: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order: raise HTTPException(status_code=404, detail="Order not found")
    
    if order.status != "shipped_pending_confirmation":
         raise HTTPException(status_code=400, detail="Order not in shipping stage")

    # Oracle Simulation
    print(f"📡 Oracle: Checking {order_id}...")
    time.sleep(1) 
    tracking_status = "DELIVERED" 
    
    if tracking_status == "DELIVERED":
        try:
            blockchain_id_to_use = get_blockchain_id(order)
            print(f"🤖 Automation Triggered. Release ID: {blockchain_id_to_use}")
            
            account = w3.eth.account.from_key(PRIVATE_KEY)
            my_address = account.address
            
            tx = contract.functions.releaseFunds(blockchain_id_to_use).build_transaction({
                'from': my_address,
                'nonce': w3.eth.get_transaction_count(my_address),
                'gas': 200000,
                'gasPrice': w3.eth.gas_price
            })
            
            signed_tx = w3.eth.account.sign_transaction(tx, private_key=PRIVATE_KEY)
            
            if hasattr(signed_tx, "rawTransaction"):
                raw_tx = signed_tx.rawTransaction
            else:
                raw_tx = signed_tx.raw_transaction
            
            tx_hash = w3.eth.send_raw_transaction(raw_tx)
            
            order.status = "completed"
            db.commit()
            
            return {
                "oracle_response": "DELIVERED",
                "action": "FUNDS_RELEASED",
                "tx_hash": w3.to_hex(tx_hash),
                "message": "Oracle released the funds."
            }
            
        except Exception as e:
            print(f"Blockchain Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))
            
    else:
        return {"oracle_response": "IN_TRANSIT", "message": "Cargo is on the way."}
    

@router.post("/{order_id}/refund")
def refund_order(
    order_id: str,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order: raise HTTPException(status_code=404, detail="Order not found")
    
    # Only Seller (if out of stock) can initiate refund (No admin panel yet)
    if order.seller_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only seller can refund")

    if order.status != "paid_locked":
        raise HTTPException(status_code=400, detail="Order cannot be refunded at this stage")

    # Find Blockchain ID
    blockchain_id_to_use = get_blockchain_id(order)
    print(f"💸 Refund Initiated. ID: {blockchain_id_to_use}")

    try:
        account = w3.eth.account.from_key(PRIVATE_KEY)
        my_address = account.address
        
        # Calling 'refundOrder' on Smart Contract
        tx = contract.functions.refundOrder(blockchain_id_to_use).build_transaction({
            'from': my_address,
            'nonce': w3.eth.get_transaction_count(my_address),
            'gas': 200000,
            'gasPrice': w3.eth.gas_price
        })
        
        signed_tx = w3.eth.account.sign_transaction(tx, private_key=PRIVATE_KEY)
        
        if hasattr(signed_tx, "rawTransaction"):
            raw_tx = signed_tx.rawTransaction
        else:
            raw_tx = signed_tx.raw_transaction
        
        tx_hash = w3.eth.send_raw_transaction(raw_tx)
        
        # Update DB State
        order.status = "refunded"
        db.commit()
        
        return {"status": "Order Refunded", "tx_hash": w3.to_hex(tx_hash)}

    except Exception as e:
        print(f"Blockchain Refund Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
# ==================== END: ./routers/order.py ====================