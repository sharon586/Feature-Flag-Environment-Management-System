import axios from 'axios';

const API_BASE = '/api/v1';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        try {
          const res = await axios.post(`${API_BASE}/auth/refresh`, { refresh_token: refresh });
          localStorage.setItem('access_token', res.data.access_token);
          localStorage.setItem('refresh_token', res.data.refresh_token);
          err.config.headers.Authorization = `Bearer ${res.data.access_token}`;
          return api.request(err.config);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(err);
  }
);

// Auth
export const authApi = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  me: () => api.get('/auth/me'),
  refresh: (refresh_token: string) =>
    api.post('/auth/refresh', { refresh_token }),
};

// Flags
export const flagsApi = {
  list: (params?: Record<string, unknown>) => api.get('/flags/', { params }),
  get: (id: number) => api.get(`/flags/${id}`),
  create: (data: Record<string, unknown>) => api.post('/flags/', data),
  update: (id: number, data: Record<string, unknown>) => api.put(`/flags/${id}`, data),
  toggle: (id: number) => api.patch(`/flags/${id}/toggle`),
  delete: (id: number) => api.delete(`/flags/${id}`),
  evaluate: (data: Record<string, unknown>) => api.post('/flags/evaluate', data),
  getAssignments: (flagId: number) => api.get(`/flags/${flagId}/assignments`),
  addAssignment: (flagId: number, data: Record<string, unknown>) =>
    api.post(`/flags/${flagId}/assignments`, data),
  removeAssignment: (flagId: number, userId: number) =>
    api.delete(`/flags/${flagId}/assignments/${userId}`),
};

// Environments
export const environmentsApi = {
  list: () => api.get('/environments/'),
  get: (id: number) => api.get(`/environments/${id}`),
  create: (data: Record<string, unknown>) => api.post('/environments/', data),
  update: (id: number, data: Record<string, unknown>) => api.put(`/environments/${id}`, data),
  delete: (id: number) => api.delete(`/environments/${id}`),
};

// Users
export const usersApi = {
  list: () => api.get('/users/'),
  get: (id: number) => api.get(`/users/${id}`),
  update: (id: number, data: Record<string, unknown>) => api.put(`/users/${id}`, data),
  delete: (id: number) => api.delete(`/users/${id}`),
  roles: () => api.get('/users/roles/list'),
};

// Analytics
export const analyticsApi = {
  dashboard: () => api.get('/analytics/dashboard'),
  auditLogs: (params?: Record<string, unknown>) => api.get('/analytics/audit-logs', { params }),
  usage: (params?: Record<string, unknown>) => api.get('/analytics/usage', { params }),
};

export default api;
