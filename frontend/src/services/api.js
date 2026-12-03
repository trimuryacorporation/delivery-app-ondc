import axios from 'axios';
import { clearSession } from '../store/authSlice.js';
import { store } from '../store/index.js';
import { getApiBaseUrl } from './runtimeConfig.js';

export const api = axios.create({ baseURL: getApiBaseUrl(import.meta.env.VITE_API_URL) });
api.interceptors.request.use(config => { const token = localStorage.getItem('trimurya-token'); if (token) config.headers.Authorization = `Bearer ${token}`; return config; });
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      store.dispatch(clearSession());
    }
    return Promise.reject(error);
  }
);
