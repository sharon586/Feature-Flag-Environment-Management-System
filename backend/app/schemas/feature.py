from pydantic import BaseModel, Field
from typing import Optional, List, Any, Dict
from datetime import datetime


class EnvironmentBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    color: Optional[str] = "#6366f1"


class EnvironmentCreate(EnvironmentBase):
    pass


class EnvironmentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None
    is_active: Optional[bool] = None


class EnvironmentResponse(EnvironmentBase):
    id: int
    is_active: bool
    created_at: datetime
    flag_count: Optional[int] = 0

    class Config:
        from_attributes = True


class FeatureFlagBase(BaseModel):
    name: str
    key: str
    description: Optional[str] = None
    environment_id: int
    rollout_percentage: Optional[float] = Field(default=0.0, ge=0, le=100)
    tags: Optional[List[str]] = []
    metadata_: Optional[Dict[str, Any]] = Field(default={}, alias="metadata")
    scheduled_enable_at: Optional[datetime] = None
    scheduled_disable_at: Optional[datetime] = None

    class Config:
        populate_by_name = True


class FeatureFlagCreate(FeatureFlagBase):
    pass


class FeatureFlagUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_enabled: Optional[bool] = None
    rollout_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    tags: Optional[List[str]] = None
    scheduled_enable_at: Optional[datetime] = None
    scheduled_disable_at: Optional[datetime] = None
    metadata_: Optional[Dict[str, Any]] = Field(default=None, alias="metadata")

    class Config:
        populate_by_name = True


class FeatureFlagResponse(BaseModel):
    id: int
    name: str
    key: str
    description: Optional[str] = None
    environment_id: int
    environment: Optional[EnvironmentResponse] = None
    is_enabled: bool
    rollout_percentage: float
    tags: Optional[List[str]] = []
    scheduled_enable_at: Optional[datetime] = None
    scheduled_disable_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    created_by_id: Optional[int] = None

    class Config:
        from_attributes = True


class FeatureRolloutBase(BaseModel):
    feature_flag_id: int
    environment_id: int
    percentage: float = Field(default=0.0, ge=0, le=100)
    strategy: str = "percentage"
    config: Optional[Dict[str, Any]] = {}


class FeatureRolloutCreate(FeatureRolloutBase):
    pass


class FeatureRolloutUpdate(BaseModel):
    percentage: Optional[float] = Field(default=None, ge=0, le=100)
    strategy: Optional[str] = None
    is_active: Optional[bool] = None
    config: Optional[Dict[str, Any]] = None


class FeatureRolloutResponse(FeatureRolloutBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserAssignmentCreate(BaseModel):
    feature_flag_id: int
    user_id: int
    is_enabled: bool = True
    reason: Optional[str] = None


class UserAssignmentResponse(BaseModel):
    id: int
    feature_flag_id: int
    user_id: int
    is_enabled: bool
    reason: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AuditLogResponse(BaseModel):
    id: int
    feature_flag_id: Optional[int] = None
    user_id: Optional[int] = None
    action: str
    entity_type: Optional[str] = None
    entity_id: Optional[int] = None
    old_value: Optional[Any] = None
    new_value: Optional[Any] = None
    ip_address: Optional[str] = None
    created_at: datetime
    user: Optional[Any] = None
    feature_flag: Optional[Any] = None

    class Config:
        from_attributes = True


class FeatureEvaluateRequest(BaseModel):
    key: str
    environment_slug: str
    user_id: Optional[int] = None


class FeatureEvaluateResponse(BaseModel):
    key: str
    is_enabled: bool
    reason: str


class DashboardStats(BaseModel):
    total_flags: int
    enabled_flags: int
    disabled_flags: int
    total_environments: int
    total_users: int
    recent_changes: int
    flags_by_environment: List[Dict[str, Any]]
    rollout_stats: List[Dict[str, Any]]
