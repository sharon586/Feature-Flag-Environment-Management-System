from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timedelta
from app.db.session import get_db
from app.models.user import User
from app.models.feature import FeatureFlag, Environment, AuditLog, FeatureUsage
from app.schemas.feature import AuditLogResponse, DashboardStats
from app.api.v1.deps import get_current_user

router = APIRouter()


@router.get("/dashboard", response_model=DashboardStats)
def dashboard_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    total_flags = db.query(FeatureFlag).count()
    enabled_flags = db.query(FeatureFlag).filter(FeatureFlag.is_enabled == True).count()
    disabled_flags = total_flags - enabled_flags
    total_environments = db.query(Environment).filter(Environment.is_active == True).count()
    total_users = db.query(User).filter(User.is_active == True).count()

    since = datetime.utcnow() - timedelta(hours=24)
    recent_changes = db.query(AuditLog).filter(AuditLog.created_at >= since).count()

    envs = db.query(Environment).filter(Environment.is_active == True).all()
    flags_by_env = []
    for env in envs:
        total = db.query(FeatureFlag).filter(FeatureFlag.environment_id == env.id).count()
        enabled = db.query(FeatureFlag).filter(
            FeatureFlag.environment_id == env.id,
            FeatureFlag.is_enabled == True
        ).count()
        flags_by_env.append({
            "environment": env.name,
            "slug": env.slug,
            "color": env.color,
            "total": total,
            "enabled": enabled,
            "disabled": total - enabled,
        })

    rollout_stats = db.query(
        FeatureFlag.name,
        FeatureFlag.key,
        FeatureFlag.rollout_percentage,
        FeatureFlag.is_enabled,
    ).filter(FeatureFlag.rollout_percentage > 0).order_by(
        FeatureFlag.rollout_percentage.desc()
    ).limit(10).all()

    rollout_list = [
        {
            "name": r.name,
            "key": r.key,
            "percentage": r.rollout_percentage,
            "is_enabled": r.is_enabled
        } for r in rollout_stats
    ]

    return DashboardStats(
        total_flags=total_flags,
        enabled_flags=enabled_flags,
        disabled_flags=disabled_flags,
        total_environments=total_environments,
        total_users=total_users,
        recent_changes=recent_changes,
        flags_by_environment=flags_by_env,
        rollout_stats=rollout_list,
    )


@router.get("/audit-logs", response_model=List[AuditLogResponse])
def get_audit_logs(
    feature_flag_id: Optional[int] = Query(None),
    user_id: Optional[int] = Query(None),
    action: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    q = db.query(AuditLog)
    if feature_flag_id:
        q = q.filter(AuditLog.feature_flag_id == feature_flag_id)
    if user_id:
        q = q.filter(AuditLog.user_id == user_id)
    if action:
        q = q.filter(AuditLog.action == action)
    logs = q.order_by(AuditLog.created_at.desc()).offset(skip).limit(limit).all()
    result = []
    for log in logs:
        result.append(AuditLogResponse(
            id=log.id,
            feature_flag_id=log.feature_flag_id,
            user_id=log.user_id,
            action=log.action,
            entity_type=log.entity_type,
            entity_id=log.entity_id,
            old_value=log.old_value,
            new_value=log.new_value,
            ip_address=log.ip_address,
            created_at=log.created_at,
            user={"id": log.user.id, "username": log.user.username} if log.user else None,
            feature_flag={"id": log.feature_flag.id, "name": log.feature_flag.name, "key": log.feature_flag.key} if log.feature_flag else None,
        ))
    return result


@router.get("/usage")
def get_usage_stats(
    feature_flag_id: Optional[int] = Query(None),
    days: int = Query(7, ge=1, le=90),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    since = datetime.utcnow() - timedelta(days=days)
    q = db.query(AuditLog).filter(AuditLog.created_at >= since)
    if feature_flag_id:
        q = q.filter(AuditLog.feature_flag_id == feature_flag_id)

    logs = q.all()
    daily = {}
    for log in logs:
        day = log.created_at.strftime("%Y-%m-%d")
        if day not in daily:
            daily[day] = {"date": day, "changes": 0, "enables": 0, "disables": 0}
        daily[day]["changes"] += 1
        if log.action == "ENABLE":
            daily[day]["enables"] += 1
        elif log.action == "DISABLE":
            daily[day]["disables"] += 1

    return sorted(daily.values(), key=lambda x: x["date"])
