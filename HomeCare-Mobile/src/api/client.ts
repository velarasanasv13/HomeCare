import axios from 'axios';
import { Platform } from 'react-native';
import { useAuthStore } from '../store/authStore';

const defaultHost = Platform.OS === 'android' ? 'http://10.0.2.2:8080/api/v1' : 'http://localhost:8080/api/v1';
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || defaultHost;

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 65000,
  headers: {
    'Content-Type': 'application/json',
    'Bypass-Tunnel-Reminder': 'true',
  },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original?._retry) {
      original._retry = true;
      const refreshToken = useAuthStore.getState().refreshToken;
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
          const { accessToken, refreshToken: nextRefresh, user } = res.data.data;
          await useAuthStore.getState().setSession(accessToken, nextRefresh, user);
          original.headers.Authorization = `Bearer ${accessToken}`;
          return api(original);
        } catch {
          await useAuthStore.getState().clearSession();
        }
      }
    }
    return Promise.reject(error);
  }
);
