from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.db.session import get_db
from app.models.user import User
from app.models.feature import Environment, FeatureFlag
from app.schemas.feature import EnvironmentCreate, EnvironmentUpdate, EnvironmentResponse
from app.api.v1.deps import get_current_user, get_current_admin

router = APIRouter()


@router.get("/", response_model=List[EnvironmentResponse])
def list_environments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    envs = db.query(Environment).all()
    result = []
    for env in envs:
        flag_count = db.query(FeatureFlag).filter(FeatureFlag.environment_id == env.id).count()
        env_dict = {
            "id": env.id,
            "name": env.name,
            "slug": env.slug,
            "description": env.description,
            "color": env.color,
            "is_active": env.is_active,
            "created_at": env.created_at,
            "flag_count": flag_count,
        }
        result.append(EnvironmentResponse(**env_dict))
    return result


@router.post("/", response_model=EnvironmentResponse, status_code=status.HTTP_201_CREATED)
def create_environment(
    env_in: EnvironmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    existing = db.query(Environment).filter(Environment.slug == env_in.slug).first()
    if existing:
        raise HTTPException(status_code=400, detail="Environment slug already exists")
    env = Environment(**env_in.model_dump())
    db.add(env)
    db.commit()
    db.refresh(env)
    resp = EnvironmentResponse(
        id=env.id, name=env.name, slug=env.slug,
        description=env.description, color=env.color,
        is_active=env.is_active, created_at=env.created_at, flag_count=0
    )
    return resp


@router.get("/{env_id}", response_model=EnvironmentResponse)
def get_environment(env_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    env = db.query(Environment).filter(Environment.id == env_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    flag_count = db.query(FeatureFlag).filter(FeatureFlag.environment_id == env.id).count()
    return EnvironmentResponse(
        id=env.id, name=env.name, slug=env.slug,
        description=env.description, color=env.color,
        is_active=env.is_active, created_at=env.created_at, flag_count=flag_count
    )


@router.put("/{env_id}", response_model=EnvironmentResponse)
def update_environment(
    env_id: int,
    env_in: EnvironmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    env = db.query(Environment).filter(Environment.id == env_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    for field, value in env_in.model_dump(exclude_unset=True).items():
        setattr(env, field, value)
    db.commit()
    db.refresh(env)
    flag_count = db.query(FeatureFlag).filter(FeatureFlag.environment_id == env.id).count()
    return EnvironmentResponse(
        id=env.id, name=env.name, slug=env.slug,
        description=env.description, color=env.color,
        is_active=env.is_active, created_at=env.created_at, flag_count=flag_count
    )


@router.delete("/{env_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_environment(
    env_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    env = db.query(Environment).filter(Environment.id == env_id).first()
    if not env:
        raise HTTPException(status_code=404, detail="Environment not found")
    flag_count = db.query(FeatureFlag).filter(FeatureFlag.environment_id == env_id).count()
    if flag_count > 0:
        raise HTTPException(status_code=400, detail="Cannot delete environment with existing flags")
    db.delete(env)
    db.commit()
