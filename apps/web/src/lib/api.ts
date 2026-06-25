import axios from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Request Interceptor: attach token ────────────────────────────
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response Interceptor: handle 401 ─────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const res = await axios.post(
          `${API_URL}/api/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const { accessToken } = res.data.data;

        // Update store with new token
        const { user } = useAuthStore.getState();
        if (user) {
          useAuthStore.getState().setAuth(user, accessToken);
        }

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch {
        useAuthStore.getState().logout();
        window.location.href = '/bn/login';
      }
    }

    return Promise.reject(error);
  }
);

// ── API Service Functions ─────────────────────────────────────────

// Auth
export const authApi = {
  login: (phone: string, password: string) =>
    api.post('/api/auth/login', { phone, password }),
  register: (data: {
    name: string;
    username: string;
    phone: string;
    password: string;
    preferredLanguage: string;
  }) => api.post('/api/auth/register', data),
  logout: () => api.post('/api/auth/logout'),
  me: () => api.get('/api/auth/me'),
};

// Posts
export const postsApi = {
  getFeed: (page = 1) => api.get(`/api/posts/feed?page=${page}`),
  getPost: (id: string) => api.get(`/api/posts/${id}`),
  createPost: (data: {
    content?: string;
    language?: string;
    visibility?: string;
    media?: unknown[];
  }) => api.post('/api/posts', data),
  updatePost: (id: string, data: object) => api.put(`/api/posts/${id}`, data),
  deletePost: (id: string) => api.delete(`/api/posts/${id}`),
  likePost: (id: string, type?: string) => api.post(`/api/posts/${id}/like`, { type }),
  commentPost: (id: string, content: string) =>
    api.post(`/api/posts/${id}/comment`, { content }),
  sharePost: (id: string, content?: string) =>
    api.post(`/api/posts/${id}/share`, { content }),
};

// Users
export const usersApi = {
  getProfile: (username: string) => api.get(`/api/users/${username}`),
  getUserPosts: (username: string, page = 1) =>
    api.get(`/api/users/${username}/posts?page=${page}`),
  updateProfile: (id: string, data: object) => api.put(`/api/users/${id}`, data),
  updateAvatar: (id: string, avatarUrl: string) =>
    api.put(`/api/users/${id}/avatar`, { avatar: avatarUrl }),
  follow: (id: string) => api.post(`/api/users/${id}/follow`),
  sendFriendRequest: (id: string) => api.post(`/api/users/${id}/friend-request`),
  declineFriendRequest: (id: string) => api.post(`/api/users/${id}/friend-request/decline`),
  getFriends: (id: string) => api.get(`/api/users/${id}/friends`),
  getSuggestions: () => api.get('/api/users/suggestions/list'),
  search: (q: string) => api.get(`/api/users/search?q=${encodeURIComponent(q)}`),
};

// Notifications
export const notificationsApi = {
  getAll: (page = 1) => api.get(`/api/notifications?page=${page}`),
  markRead: (id: string) => api.put(`/api/notifications/${id}/read`),
  markAllRead: () => api.put('/api/notifications/read-all'),
  delete: (id: string) => api.delete(`/api/notifications/${id}`),
};
