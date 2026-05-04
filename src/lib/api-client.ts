import axios from 'axios';

// In production with Vercel Services, backend is at /_/backend
// In development, use localhost:3001
const API_URL = import.meta.env.PROD
  ? '/_/backend'
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Request interceptor - add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const response = await api.post('/api/auth/refresh');
        const newToken = response.data.accessToken;
        localStorage.setItem('access_token', newToken);

        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed - logout user
        localStorage.removeItem('access_token');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),

  register: (email: string, password: string) =>
    api.post('/api/auth/register', { email, password }),

  logout: () => api.post('/api/auth/logout'),

  me: () => api.get('/api/auth/me'),
};

// Schools API
export const schoolsAPI = {
  getAll: () => api.get('/api/schools'),

  getById: (id: string) => api.get(`/api/schools/${id}`),

  bulkImport: (schools: any[]) => api.post('/api/schools/bulk', schools),

  refresh: () => api.post('/api/schools/refresh'),
};

// Applications API
export const applicationsAPI = {
  getAll: () => api.get('/api/applications'),

  create: (data: any) => api.post('/api/applications', data),

  update: (id: string, data: any) => api.put(`/api/applications/${id}`, data),

  delete: (id: string) => api.delete(`/api/applications/${id}`),

  export: () => api.get('/api/applications/export'),

  getLogs: (id: string) => api.get(`/api/applications/${id}/logs`),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => api.get('/api/dashboard/stats'),
};
