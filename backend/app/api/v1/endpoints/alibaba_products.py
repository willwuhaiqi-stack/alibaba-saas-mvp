from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.models.tenant import Tenant
from app.core.alibaba_client import AlibabaClient, MockAlibabaClient
from app.core.config import settings
from typing import List, Optional
from pydantic import BaseModel

router = APIRouter()

class AlibabaProduct(BaseModel):
    product_id: int
    subject: str
    image_urls: List[str]
    price: str
    moq: str

@router.get("/products/sync", response_model=List[AlibabaProduct])
def sync_products(
    db: Session = Depends(deps.get_db),
    current_user = Depends(deps.get_current_active_user),
):
    """
    Sync products from Alibaba.com using alibaba.icbu.product.list.get
    """
    tenant = db.query(Tenant).filter(Tenant.id == current_user.tenant_id).first()
    if not tenant or not tenant.alibaba_access_token:
        # In mock mode, allow without real token
        if not settings.MOCK_ALIBABA_API:
            raise HTTPException(status_code=400, detail="Alibaba account not connected")

    try:
        if settings.MOCK_ALIBABA_API:
            client = MockAlibabaClient("mock_token")
        else:
            client = AlibabaClient(tenant.alibaba_access_token)
        
        # API: alibaba.icbu.product.list.get
        # Docs: https://open.alibaba.com/doc/api.htm?cid=20966&path=alibaba.icbu.product.list.get
        # Common params: page_no, page_size, subject, etc.
        # Let's fetch first page, 20 items
        params = {
            "page_no": 1,
            "page_size": 20,
            # "subject": "", # Optional filter
        }
        
        # Note: The response structure depends on the API.
        # Usually: {"alibaba_icbu_product_list_get_response": {"result": {"products": [...]}}}
        result_body = client.execute("alibaba.icbu.product.list.get", "POST", params)
        
        # Parse response (Defensive coding as API response structure might vary)
        response_wrapper = result_body.get("alibaba_icbu_product_list_get_response", {})
        result = response_wrapper.get("result", {})
        
        # Check for business error in result
        if not result:
             # Try direct access if structure is different
             # Or maybe error in result?
             pass
             
        products_data = result.get("products", {}).get("alibaba_product_brief_response", [])
        
        # If products is a list directly (rare but possible in some SDKs), handle it
        if isinstance(result.get("products"), list):
             products_data = result.get("products")

        mapped_products = []
        for p in products_data:
            # Map API fields to our Schema
            # Fields: product_id, subject, main_image, f_o_b_price, min_order_quantity
            mapped_products.append(AlibabaProduct(
                product_id=p.get("product_id"),
                subject=p.get("subject", "No Title"),
                image_urls=[p.get("main_image").get("images")[0]] if p.get("main_image") and p.get("main_image").get("images") else [],
                price=p.get("f_o_b_price", "N/A"),
                moq=p.get("min_order_quantity", "N/A")
            ))
            
        return mapped_products

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Sync Failed: {str(e)}")
