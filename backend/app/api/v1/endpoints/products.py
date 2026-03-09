from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.api import deps
from app.schemas.product import Product, ProductCreate, ProductUpdate
from app.models.product import Product as ProductModel

router = APIRouter()

@router.get("/", response_model=List[Product])
def read_products(
    db: Session = Depends(deps.get_db),
    skip: int = 0,
    limit: int = 100,
    current_user = Depends(deps.get_current_active_user),
):
    # Tenant isolation logic: filter by current_user.tenant_id
    products = db.query(ProductModel).filter(
        ProductModel.tenant_id == current_user.tenant_id
    ).offset(skip).limit(limit).all()
    return products

@router.post("/", response_model=Product)
def create_product(
    product_in: ProductCreate,
    db: Session = Depends(deps.get_db),
    current_user = Depends(deps.get_current_active_user),
):
    product = ProductModel(
        **product_in.dict(),
        tenant_id=current_user.tenant_id
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product
