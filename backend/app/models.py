# ==================== START: ./models.py ====================
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Float
from sqlalchemy.orm import relationship
from database import Base   # <--- REMOVE THE DOT IF PRESENT

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String)  # "buyer" or "seller"
    wallet_address = Column(String, nullable=True) 

    # --- RELATIONSHIPS ---
    # Products owned by the seller
    products = relationship("Product", back_populates="seller")
    
    # ORDERS BOUGHT BY USER (User is Buyer)
    orders_bought = relationship(
        "Order", 
        foreign_keys="[Order.buyer_id]", 
        back_populates="buyer"
    )

    # ORDERS SOLD BY USER (User is Seller)
    orders_sold = relationship(
        "Order", 
        foreign_keys="[Order.seller_id]", 
        back_populates="seller"
    )

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String)
    price_eth = Column(Float)
    image_url = Column(String)
    seller_id = Column(Integer, ForeignKey("users.id"))

    seller = relationship("User", back_populates="products")

class Order(Base):
    __tablename__ = "orders"

    id = Column(String, primary_key=True) # "order_12345"
    ucp_session_id = Column(String, nullable=True) # Lock key in Blockchain
    # Two different Foreign Keys
    buyer_id = Column(Integer, ForeignKey("users.id"))
    seller_id = Column(Integer, ForeignKey("users.id"))
    
    product_json = Column(String)
    total_price_eth = Column(Float)
    
    status = Column(String, default="pending") 
    tx_hash = Column(String, nullable=True) 
    
    # --- RELATIONSHIPS ---
    # Who is the buyer?
    buyer = relationship(
        "User", 
        foreign_keys=[buyer_id], 
        back_populates="orders_bought"
    )

    # Who is the seller?
    seller = relationship(
        "User", 
        foreign_keys=[seller_id], 
        back_populates="orders_sold"
    )

class CheckoutSession(Base):
    __tablename__ = "checkout_sessions"

    id = Column(String, primary_key=True, index=True) # UUID will be here
    session_data = Column(String) # All UCP JSON data stored as string
    created_at = Column(String, default="now") 
    updated_at = Column(String, nullable=True)
# ==================== END: ./models.py ====================