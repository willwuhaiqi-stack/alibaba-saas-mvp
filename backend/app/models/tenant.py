from sqlalchemy import Column, String, Boolean, DateTime
from app.db.session import Base
from app.models.mixins import TimestampMixin
import uuid

class Tenant(Base, TimestampMixin):
    __tablename__ = "tenants"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    domain = Column(String(255), unique=True, index=True) # For custom domains
    plan = Column(String(50), default="free")
    is_active = Column(Boolean, default=True)

    # Alibaba OAuth Data
    alibaba_access_token = Column(String(255), nullable=True)
    alibaba_refresh_token = Column(String(255), nullable=True)
    alibaba_user_id = Column(String(100), nullable=True)
    alibaba_token_expires_at = Column(DateTime, nullable=True)
