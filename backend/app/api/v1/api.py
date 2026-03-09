from fastapi import APIRouter
from app.api.v1.endpoints import products, login, alibaba, alibaba_products, debug

api_router = APIRouter()

@api_router.get("/health")
def health_check():
    return {"status": "ok"}

api_router.include_router(login.router, tags=["login"])
api_router.include_router(products.router, prefix="/products", tags=["products"])
api_router.include_router(alibaba.router, prefix="/alibaba", tags=["alibaba"])
api_router.include_router(alibaba_products.router, prefix="/alibaba", tags=["alibaba_products"])
api_router.include_router(debug.router, prefix="/debug", tags=["debug"])
