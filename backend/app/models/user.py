from sqlalchemy import Column, String, Enum, Boolean
from app.db.session import Base
from app.models.mixins import TimestampMixin, TenantMixin
import uuid
import enum

class UserRole(str, enum.Enum):
    SUPER_ADMIN = "super_admin"
    TENANT_ADMIN = "tenant_admin"
    END_USER = "end_user"

class User(Base, TenantMixin, TimestampMixin):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255))
    is_active = Column(Boolean, default=True)
    role = Column(Enum(UserRole), default=UserRole.END_USER)
