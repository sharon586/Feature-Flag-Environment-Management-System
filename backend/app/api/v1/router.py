from fastapi import APIRouter
from app.api.v1.endpoints import auth, users, flags, environments, analytics

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(flags.router, prefix="/flags", tags=["Feature Flags"])
api_router.include_router(environments.router, prefix="/environments", tags=["Environments"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
