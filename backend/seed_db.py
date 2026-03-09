import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.session import SessionLocal, engine, Base
from app.models.user import User, UserRole
from app.models.tenant import Tenant
from app.core.security import get_password_hash

def init_db():
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    # Check if tenant exists
    tenant = db.query(Tenant).filter(Tenant.name == "Demo Tenant").first()
    if not tenant:
        tenant = Tenant(name="Demo Tenant", domain="demo", plan="pro")
        db.add(tenant)
        db.commit()
        db.refresh(tenant)
        print(f"Created Tenant: {tenant.id}")
    else:
        print(f"Tenant exists: {tenant.id}")

    # Check if user exists
    user = db.query(User).filter(User.email == "admin@example.com").first()
    if not user:
        user = User(
            email="admin@example.com",
            hashed_password=get_password_hash("password123"),
            full_name="Admin User",
            tenant_id=tenant.id,
            role=UserRole.SUPER_ADMIN
        )
        db.add(user)
        db.commit()
        print(f"Created User: admin@example.com / password123")
    else:
        print("User admin@example.com already exists")
        
    db.close()

if __name__ == "__main__":
    init_db()
