# app/routers/product.py
import shutil
import os
import uuid
from typing import List

# FastAPI importlarına File, UploadFile ve Form eklendi
from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form
from sqlalchemy.orm import Session

import database, models, schemas
from utils import security
router = APIRouter(prefix="/products", tags=["Products"])
UPLOAD_DIR = "uploads"


# 1. Ürünleri Listele (Herkese Açık - Agent Burayı Kullanacak)
@router.get("/", response_model=List[schemas.ProductResponse])
def get_products(search: str = "", db: Session = Depends(database.get_db)):
    query = db.query(models.Product)
    if search:
        # Basit text search (Agent için "kırmızı tshirt" gibi aramalar)
        query = query.filter(models.Product.name.contains(search) | models.Product.description.contains(search))
    return query.all()

# 2. Ürün Ekle (GÜNCELLENDİ: Dosya Yükleme Destekli)
@router.post("/", response_model=schemas.ProductResponse)
def create_product(
    # JSON body yerine Form(...) ve File(...) kullanıyoruz
    name: str = Form(...),
    description: str = Form(...),
    price_eth: float = Form(...),
    image: UploadFile = File(...), # <-- Dosya buradan geliyor
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    if current_user.role != "seller":
        raise HTTPException(status_code=403, detail="Only sellers can add products")
    
    # Dosya ismini benzersiz yap (uuid kullan)
    # image.filename = "resim.png" -> uzantısını alıyoruz
    extension = image.filename.split(".")[-1]
    unique_filename = f"{uuid.uuid4()}.{extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    # Dosyayı diske kaydet
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)
        
    # Veritabanı için tam URL oluştur
    # Not: Gerçek sunucuda 'http://domain.com/uploads/...' olmalı.
    # Localhost için böyle yapıyoruz:
    image_url_db = f"http://127.0.0.1:8000/uploads/{unique_filename}"
    
    # Veritabanına kaydet
    new_product = models.Product(
        name=name,
        description=description,
        price_eth=price_eth,
        image_url=image_url_db, # Artık yerel dosya yolunu kaydediyoruz
        seller_id=current_user.id
    )
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    
    return new_product

# 3. Satıcının Kendi Ürünleri (Dashboard İçin)
@router.get("/my-products", response_model=List[schemas.ProductResponse])
def get_my_products(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(security.get_current_user)
):
    return db.query(models.Product).filter(models.Product.seller_id == current_user.id).all()