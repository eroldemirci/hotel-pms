import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import type { ApiError } from '@/types';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

/** Set VITE_USE_MOCK=false to hit the real API. */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

const TOKEN_KEY = 'hpms.access_token';
const REFRESH_KEY = 'hpms.refresh_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (accessToken: string, refreshToken: string) => {
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // Multi-property setups scope every request to the active hotel.
  const propertyId = localStorage.getItem('hpms.property_id');
  if (propertyId) config.headers['X-Property-Id'] = propertyId;
  return config;
});

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken() {
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) throw new Error('refresh_token_missing');
  const { data } = await axios.post<{ accessToken: string; refreshToken: string }>(
    `${API_BASE_URL}/auth/refresh`,
    { refreshToken },
  );
  tokenStore.set(data.accessToken, data.refreshToken);
  return data.accessToken;
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ code?: string; message?: string; details?: Record<string, string[]> }>) => {
    const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;

    // Refresh once on 401, then replay. Concurrent 401s share one refresh.
    if (error.response?.status === 401 && original && !original._retried) {
      original._retried = true;
      try {
        refreshPromise ||= refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
        const token = await refreshPromise;
        original.headers = { ...original.headers, Authorization: `Bearer ${token}` };
        return http.request(original);
      } catch {
        tokenStore.clear();
        window.dispatchEvent(new CustomEvent('hpms:unauthorized'));
      }
    }

    const normalized: ApiError = {
      status: error.response?.status ?? 0,
      code: error.response?.data?.code ?? 'network_error',
      message: error.response?.data?.message ?? error.message,
      details: error.response?.data?.details,
    };
    return Promise.reject(normalized);
  },
);

/**
 * All service calls go through here. In mock mode `mockFn` runs instead of the
 * request, which keeps the mock and the real call on the same signature.
 */
export async function request<T>(config: AxiosRequestConfig, mockFn?: () => Promise<T> | T): Promise<T> {
  if (USE_MOCK && mockFn) {
    return mockFn();
  }
  const response = await http.request<T>(config);
  return response.data;
}
