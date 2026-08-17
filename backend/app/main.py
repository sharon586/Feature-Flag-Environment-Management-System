from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.router import api_router
from app.db.session import engine
from app.models import Base

# Create all tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Feature Flag Management System",
    description="Centralized platform to manage application feature flags across environments",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "service": "Feature Flag Management System", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}


@app.on_event("startup")
async def startup_event():
    from app.db.session import SessionLocal
    from app.models.user import User, Role
    from app.models.feature import Environment
    from app.core.security import get_password_hash

    db = SessionLocal()
    try:
        # Seed roles
        roles_data = [
            {"name": "super_admin", "description": "Full system access"},
            {"name": "admin", "description": "Admin access"},
            {"name": "developer", "description": "Developer access"},
            {"name": "viewer", "description": "Read-only access"},
        ]
        for r in roles_data:
            if not db.query(Role).filter(Role.name == r["name"]).first():
                db.add(Role(**r))
        db.commit()

        # Seed admin user
        if not db.query(User).filter(User.username == "admin").first():
            admin_role = db.query(Role).filter(Role.name == "super_admin").first()
            admin = User(
                email="admin@flagsystem.com",
                username="admin",
                full_name="System Administrator",
                hashed_password=get_password_hash("Admin@123"),
                role_id=admin_role.id,
            )
            db.add(admin)
            db.commit()

        # Seed environments
        envs = [
            {"name": "Development", "slug": "development", "description": "Development environment", "color": "#22c55e"},
            {"name": "Testing", "slug": "testing", "description": "Testing/QA environment", "color": "#f59e0b"},
            {"name": "Staging", "slug": "staging", "description": "Pre-production staging", "color": "#8b5cf6"},
            {"name": "Production", "slug": "production", "description": "Live production environment", "color": "#ef4444"},
        ]
        for e in envs:
            if not db.query(Environment).filter(Environment.slug == e["slug"]).first():
                db.add(Environment(**e))
        db.commit()
    except Exception as ex:
        db.rollback()
        print(f"Startup seed error: {ex}")
    finally:
        db.close()
