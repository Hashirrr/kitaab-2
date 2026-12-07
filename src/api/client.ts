import axios from 'axios';

// Route through Vite proxy `/api` in development to eliminate browser CORS
export const API_BASE_URL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_URL || 'https://api.kitaab.me');

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'accept': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('backoffice_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('backoffice_access_token');
      localStorage.removeItem('backoffice_auth');
      // Trigger a state reload or redirect to login if unauthorized
      window.dispatchEvent(new Event('auth_unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
