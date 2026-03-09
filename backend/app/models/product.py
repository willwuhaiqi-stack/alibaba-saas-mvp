from sqlalchemy import Column, String, Float, Text
from app.db.session import Base
from app.models.mixins import TimestampMixin, TenantMixin
import uuid

class Product(Base, TenantMixin, TimestampMixin):
    __tablename__ = "products"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), index=True, nullable=False)
    description = Column(Text)
    price = Column(Float, default=0.0)
    sku = Column(String(100), index=True)
