# ==================== START: ./schemas.py ====================
from pydantic import BaseModel
from typing import Optional, List

# --- AUTH SCHEMAS ---
class UserBase(BaseModel):
    email: str
    role: str # 'buyer' or 'seller'

class UserCreate(UserBase):
    password: str
    wallet_address: Optional[str] = None # Mandatory only for sellers

class UserResponse(UserBase):
    id: int
    wallet_address: Optional[str] = None
    
    class Config:
        from_attributes = True # Enables ORM mode

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# --- PRODUCT SCHEMAS ---
class ProductBase(BaseModel):
    name: str
    description: str
    price_eth: float
    image_url: str

class ProductCreate(ProductBase):
    pass

class ProductResponse(ProductBase):
    id: int
    seller_id: int
    seller_wallet: Optional[str] = None
    
    class Config:
        from_attributes = True
# ==================== END: ./schemas.py ====================