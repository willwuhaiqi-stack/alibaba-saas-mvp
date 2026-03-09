from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.orm import declared_attr
from datetime import datetime

class TenantMixin:
    @declared_attr
    def tenant_id(cls):
        return Column(String(36), ForeignKey("tenants.id"), nullable=False, index=True)

class TimestampMixin:
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
