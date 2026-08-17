export interface Role {
  id: number;
  name: string;
  description?: string;
}

export interface User {
  id: number;
  email: string;
  username: string;
  full_name?: string;
  role_id: number;
  role?: Role;
  is_active: boolean;
  created_at: string;
  last_login?: string;
}

export interface AuthState {
  user: User | null;
  access_token: string | null;
  refresh_token: string | null;
  isAuthenticated: boolean;
}

export interface Environment {
  id: number;
  name: string;
  slug: string;
  description?: string;
  color: string;
  is_active: boolean;
  created_at: string;
  flag_count?: number;
}

export interface FeatureFlag {
  id: number;
  name: string;
  key: string;
  description?: string;
  environment_id: number;
  environment?: Environment;
  is_enabled: boolean;
  rollout_percentage: number;
  tags?: string[];
  scheduled_enable_at?: string;
  scheduled_disable_at?: string;
  created_at: string;
  updated_at: string;
  created_by_id?: number;
}

export interface AuditLog {
  id: number;
  feature_flag_id?: number;
  user_id?: number;
  action: string;
  entity_type?: string;
  entity_id?: number;
  old_value?: Record<string, unknown>;
  new_value?: Record<string, unknown>;
  ip_address?: string;
  created_at: string;
  user?: { id: number; username: string };
  feature_flag?: { id: number; name: string; key: string };
}

export interface DashboardStats {
  total_flags: number;
  enabled_flags: number;
  disabled_flags: number;
  total_environments: number;
  total_users: number;
  recent_changes: number;
  flags_by_environment: Array<{
    environment: string;
    slug: string;
    color: string;
    total: number;
    enabled: number;
    disabled: number;
  }>;
  rollout_stats: Array<{
    name: string;
    key: string;
    percentage: number;
    is_enabled: boolean;
  }>;
}

export interface UserAssignment {
  id: number;
  feature_flag_id: number;
  user_id: number;
  is_enabled: boolean;
  reason?: string;
  created_at: string;
}
