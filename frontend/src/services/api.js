import axios from 'axios';

// Use the same origin in production (Cloudflare Pages proxies /api to Django).
// Vite proxies /api to the local Django server during development.
const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({ baseURL, withCredentials: true, timeout: 10000, headers: { Accept: 'application/json' } });

export function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method)) {
    config.headers['X-CSRFToken'] = readCookie('csrftoken');
  }
  return config;
});

export function errorMessage(error, fallback = 'The request could not be completed.') {
  return error?.response?.data?.detail || error?.response?.data?.non_field_errors?.[0] || fallback;
}
