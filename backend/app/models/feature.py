from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Float, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class Environment(Base):
    __tablename__ = "environments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    slug = Column(String(50), unique=True, nullable=False)
    description = Column(Text)
    color = Column(String(20), default="#6366f1")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    feature_flags = relationship("FeatureFlag", back_populates="environment")
    rollouts = relationship("FeatureRollout", back_populates="environment")


class FeatureFlag(Base):
    __tablename__ = "feature_flags"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    key = Column(String(200), nullable=False, index=True)
    description = Column(Text)
    environment_id = Column(Integer, ForeignKey("environments.id"), nullable=False)
    is_enabled = Column(Boolean, default=False)
    rollout_percentage = Column(Float, default=0.0)
    tags = Column(JSON, default=list)
    metadata_ = Column("metadata", JSON, default=dict)
    scheduled_enable_at = Column(DateTime(timezone=True), nullable=True)
    scheduled_disable_at = Column(DateTime(timezone=True), nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    environment = relationship("Environment", back_populates="feature_flags")
    created_by = relationship("User", foreign_keys=[created_by_id])
    rollouts = relationship("FeatureRollout", back_populates="feature_flag", cascade="all, delete-orphan")
    user_assignments = relationship("UserAssignment", back_populates="feature_flag", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="feature_flag")
    usage_stats = relationship("FeatureUsage", back_populates="feature_flag", cascade="all, delete-orphan")


class FeatureRollout(Base):
    __tablename__ = "feature_rollouts"

    id = Column(Integer, primary_key=True, index=True)
    feature_flag_id = Column(Integer, ForeignKey("feature_flags.id"), nullable=False)
    environment_id = Column(Integer, ForeignKey("environments.id"), nullable=False)
    percentage = Column(Float, default=0.0)
    strategy = Column(String(50), default="percentage")
    config = Column(JSON, default=dict)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    feature_flag = relationship("FeatureFlag", back_populates="rollouts")
    environment = relationship("Environment", back_populates="rollouts")


class UserAssignment(Base):
    __tablename__ = "user_assignments"

    id = Column(Integer, primary_key=True, index=True)
    feature_flag_id = Column(Integer, ForeignKey("feature_flags.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    is_enabled = Column(Boolean, default=True)
    reason = Column(String(500))
    assigned_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    feature_flag = relationship("FeatureFlag", back_populates="user_assignments")
    user = relationship("User", foreign_keys=[user_id], back_populates="user_assignments")
    assigned_by = relationship("User", foreign_keys=[assigned_by_id])


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    feature_flag_id = Column(Integer, ForeignKey("feature_flags.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(100))
    entity_id = Column(Integer)
    old_value = Column(JSON)
    new_value = Column(JSON)
    ip_address = Column(String(50))
    user_agent = Column(String(500))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    feature_flag = relationship("FeatureFlag", back_populates="audit_logs")
    user = relationship("User", back_populates="audit_logs")


class FeatureUsage(Base):
    __tablename__ = "feature_usage"

    id = Column(Integer, primary_key=True, index=True)
    feature_flag_id = Column(Integer, ForeignKey("feature_flags.id"), nullable=False)
    date = Column(DateTime(timezone=True), server_default=func.now())
    evaluation_count = Column(Integer, default=0)
    enabled_count = Column(Integer, default=0)
    disabled_count = Column(Integer, default=0)

    feature_flag = relationship("FeatureFlag", back_populates="usage_stats")
