# ==================== START: ./routers/agent.py ====================
import os
import google.generativeai as genai
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
import database, models, schemas

from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/agent", tags=["Agent"])

# Read API Key
API_KEY = os.getenv("GOOGLE_API_KEY")

if not API_KEY:
    print("🚨 ERROR: GOOGLE_API_KEY not found!")
else:
    print(f"✅ Gemini API Key Loaded: {API_KEY[:5]}...") 

genai.configure(api_key=API_KEY)
model = genai.GenerativeModel('gemini-2.0-flash') 

router = APIRouter(prefix="/agent", tags=["AI Agent"])

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    reply: str
    products: List[schemas.ProductResponse] = []

@router.post("/chat", response_model=ChatResponse)
def chat_with_agent(req: ChatRequest, db: Session = Depends(database.get_db)):
    user_message = req.message
    
    # STEP 1: Intent Analysis and Keyword Extraction
    # We ask the Agent: Extract product search keyword. If none, say "NO_SEARCH".
    prompt = f"""
    You are a shopping assistant backend for a crypto e-commerce site. The user says: "{user_message}".
    If the user is looking for a product, extract the search keyword in English (e.g., 'red shirt', 'iphone').
    If the user is just saying hello or asking general questions, reply with "NO_SEARCH".
    Output only the keyword or "NO_SEARCH".
    """
    
    response = model.generate_content(prompt)
    search_term = response.text.strip()
    
    found_products = []
    
    # STEP 2: Query Database if search term exists
    if search_term != "NO_SEARCH":
        print(f"🔎 Agent Searching for: {search_term}")
        # SQL LIKE query
        found_products = db.query(models.Product).filter(
            models.Product.name.contains(search_term) | 
            models.Product.description.contains(search_term)
        ).all()

    # STEP 3: Create Final Response
    # Provide found products as context to the Agent.
    product_context = "\n".join([f"- {p.name} ({p.price_eth} ETH)" for p in found_products])
    
    final_prompt = f"""
    User message: "{user_message}"
    Search results from database:
    {product_context if found_products else "No products found in database."}

    Act as a helpful sales assistant named "UCP Bot".
    1. If products were found, briefly mention them and encourage the user to click "Add to Cart".
    2. If no products found but the user asked for one, apologize politely.
    3. If it was general chat, just be friendly and professional.
    4. Keep the response short, concise, and strictly in English.
    """
    
    final_reply = model.generate_content(final_prompt).text
    
    return {
        "reply": final_reply,
        "products": found_products
    }
# ==================== END: ./routers/agent.py ====================