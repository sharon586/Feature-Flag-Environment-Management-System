from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.db.session import get_db
from app.models.user import User
from app.models.feature import FeatureFlag, AuditLog, UserAssignment
from app.schemas.feature import (
    FeatureFlagCreate, FeatureFlagUpdate, FeatureFlagResponse,
    UserAssignmentCreate, UserAssignmentResponse,
    FeatureEvaluateRequest, FeatureEvaluateResponse
)
from app.api.v1.deps import get_current_user, get_current_admin
from app.db.redis import cache_get, cache_set, cache_delete_pattern
import json
import hashlib

router = APIRouter()


def log_audit(db: Session, user_id: int, action: str, entity_type: str, entity_id: int,
              old_value=None, new_value=None, feature_flag_id=None, ip_address=None):
    log = AuditLog(
        user_id=user_id,
        feature_flag_id=feature_flag_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        old_value=old_value,
        new_value=new_value,
        ip_address=ip_address,
    )
    db.add(log)


@router.get("/", response_model=List[FeatureFlagResponse])
def list_flags(
    environment_id: Optional[int] = Query(None),
    is_enabled: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(FeatureFlag)
    if environment_id:
        q = q.filter(FeatureFlag.environment_id == environment_id)
    if is_enabled is not None:
        q = q.filter(FeatureFlag.is_enabled == is_enabled)
    if search:
        q = q.filter(
            FeatureFlag.name.ilike(f"%{search}%") |
            FeatureFlag.key.ilike(f"%{search}%")
        )
    return q.order_by(FeatureFlag.created_at.desc()).offset(skip).limit(limit).all()


@router.post("/", response_model=FeatureFlagResponse, status_code=status.HTTP_201_CREATED)
def create_flag(
    flag_in: FeatureFlagCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing = db.query(FeatureFlag).filter(
        FeatureFlag.key == flag_in.key,
        FeatureFlag.environment_id == flag_in.environment_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Flag key already exists in this environment")

    flag = FeatureFlag(
        name=flag_in.name,
        key=flag_in.key,
        description=flag_in.description,
        environment_id=flag_in.environment_id,
        rollout_percentage=flag_in.rollout_percentage,
        tags=flag_in.tags,
        scheduled_enable_at=flag_in.scheduled_enable_at,
        scheduled_disable_at=flag_in.scheduled_disable_at,
        created_by_id=current_user.id,
    )
    db.add(flag)
    db.flush()
    log_audit(db, current_user.id, "CREATE", "feature_flag", flag.id,
              new_value={"name": flag.name, "key": flag.key},
              feature_flag_id=flag.id,
              ip_address=request.client.host if request.client else None)
    db.commit()
    db.refresh(flag)
    cache_delete_pattern("flags:*")
    return flag


@router.get("/{flag_id}", response_model=FeatureFlagResponse)
def get_flag(flag_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    flag = db.query(FeatureFlag).filter(FeatureFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return flag


@router.put("/{flag_id}", response_model=FeatureFlagResponse)
def update_flag(
    flag_id: int,
    flag_in: FeatureFlagUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    flag = db.query(FeatureFlag).filter(FeatureFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Feature flag not found")

    old_value = {"is_enabled": flag.is_enabled, "rollout_percentage": flag.rollout_percentage}
    update_data = flag_in.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        if field == "metadata_":
            setattr(flag, "metadata_", value)
        else:
            setattr(flag, field, value)

    log_audit(db, current_user.id, "UPDATE", "feature_flag", flag_id,
              old_value=old_value,
              new_value=update_data,
              feature_flag_id=flag_id,
              ip_address=request.client.host if request.client else None)
    db.commit()
    db.refresh(flag)
    cache_delete_pattern("flags:*")
    return flag


@router.patch("/{flag_id}/toggle", response_model=FeatureFlagResponse)
def toggle_flag(
    flag_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    flag = db.query(FeatureFlag).filter(FeatureFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    old_state = flag.is_enabled
    flag.is_enabled = not flag.is_enabled
    log_audit(db, current_user.id,
              "ENABLE" if flag.is_enabled else "DISABLE",
              "feature_flag", flag_id,
              old_value={"is_enabled": old_state},
              new_value={"is_enabled": flag.is_enabled},
              feature_flag_id=flag_id,
              ip_address=request.client.host if request.client else None)
    db.commit()
    db.refresh(flag)
    cache_delete_pattern("flags:*")
    return flag


@router.delete("/{flag_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_flag(
    flag_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin)
):
    flag = db.query(FeatureFlag).filter(FeatureFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    log_audit(db, current_user.id, "DELETE", "feature_flag", flag_id,
              old_value={"name": flag.name, "key": flag.key},
              feature_flag_id=flag_id,
              ip_address=request.client.host if request.client else None)
    db.delete(flag)
    db.commit()
    cache_delete_pattern("flags:*")


@router.post("/evaluate", response_model=FeatureEvaluateResponse)
def evaluate_flag(
    req: FeatureEvaluateRequest,
    db: Session = Depends(get_db)
):
    from app.models.feature import Environment
    env = db.query(Environment).filter(Environment.slug == req.environment_slug).first()
    if not env:
        return FeatureEvaluateResponse(key=req.key, is_enabled=False, reason="Environment not found")

    flag = db.query(FeatureFlag).filter(
        FeatureFlag.key == req.key,
        FeatureFlag.environment_id == env.id
    ).first()

    if not flag:
        return FeatureEvaluateResponse(key=req.key, is_enabled=False, reason="Flag not found")
    if not flag.is_enabled:
        return FeatureEvaluateResponse(key=req.key, is_enabled=False, reason="Flag disabled")

    if req.user_id:
        assignment = db.query(UserAssignment).filter(
            UserAssignment.feature_flag_id == flag.id,
            UserAssignment.user_id == req.user_id
        ).first()
        if assignment:
            return FeatureEvaluateResponse(
                key=req.key,
                is_enabled=assignment.is_enabled,
                reason="User assignment"
            )

    if flag.rollout_percentage >= 100:
        return FeatureEvaluateResponse(key=req.key, is_enabled=True, reason="Full rollout")

    if flag.rollout_percentage <= 0:
        return FeatureEvaluateResponse(key=req.key, is_enabled=False, reason="No rollout")

    seed = f"{flag.key}:{req.user_id or 'anonymous'}"
    hash_val = int(hashlib.md5(seed.encode()).hexdigest(), 16) % 100
    is_in = hash_val < flag.rollout_percentage

    return FeatureEvaluateResponse(
        key=req.key,
        is_enabled=is_in,
        reason=f"Percentage rollout ({flag.rollout_percentage}%)"
    )


@router.post("/{flag_id}/assignments", response_model=UserAssignmentResponse)
def assign_user(
    flag_id: int,
    assignment_in: UserAssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    flag = db.query(FeatureFlag).filter(FeatureFlag.id == flag_id).first()
    if not flag:
        raise HTTPException(status_code=404, detail="Feature flag not found")

    existing = db.query(UserAssignment).filter(
        UserAssignment.feature_flag_id == flag_id,
        UserAssignment.user_id == assignment_in.user_id
    ).first()

    if existing:
        existing.is_enabled = assignment_in.is_enabled
        existing.reason = assignment_in.reason
        db.commit()
        db.refresh(existing)
        return existing

    assignment = UserAssignment(
        feature_flag_id=flag_id,
        user_id=assignment_in.user_id,
        is_enabled=assignment_in.is_enabled,
        reason=assignment_in.reason,
        assigned_by_id=current_user.id
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return assignment


@router.get("/{flag_id}/assignments", response_model=List[UserAssignmentResponse])
def get_assignments(
    flag_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(UserAssignment).filter(UserAssignment.feature_flag_id == flag_id).all()


@router.delete("/{flag_id}/assignments/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_assignment(
    flag_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    assignment = db.query(UserAssignment).filter(
        UserAssignment.feature_flag_id == flag_id,
        UserAssignment.user_id == user_id
    ).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    db.delete(assignment)
    db.commit()
