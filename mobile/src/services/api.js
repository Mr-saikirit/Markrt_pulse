import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://YOUR-BACKEND-URL:8000'; // Change to your deployed URL

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('ramdas_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  r => r,
  async (error) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('ramdas_token');
      await SecureStore.deleteItemAsync('ramdas_user');
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post('/login', data),
  register: (data) => api.post('/register', data),
  getMe: () => api.get('/me'),
};

export const stockAPI = {
  getAll: (params) => api.get('/stocks', { params }),
  getOverview: () => api.get('/stocks/overview'),
  getStock: (symbol) => api.get(`/stock/${symbol}`),
  getSignal: (symbol) => api.get(`/signal/${symbol}`),
  getHistory: (symbol, period) => api.get(`/history/${symbol}`, { params: { period } }),
  search: (q) => api.get('/search/stocks', { params: { q } }),
};

export const portfolioAPI = {
  get: () => api.get('/portfolio'),
  add: (data) => api.post('/portfolio/add', data),
  remove: (symbol) => api.delete(`/portfolio/${symbol}`),
};

export default api;
