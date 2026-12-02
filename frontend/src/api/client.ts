import axios from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshPromise: Promise<{ accessToken: string; user: unknown } | null> | null = null;

async function requestRefresh() {
  try {
    const { data } = await axios.post('/api/auth/refresh', {}, { withCredentials: true });
    accessToken = data.accessToken as string;
    window.dispatchEvent(new CustomEvent('auth:tokens', { detail: data }));
    return data as { accessToken: string; user: unknown };
  } catch {
    accessToken = null;
    window.dispatchEvent(new Event('auth:logout'));
    return null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as (typeof error.config & { _retry?: boolean }) | undefined;
    const url = String(original?.url ?? '');
    const isAuth = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh') || url.includes('/auth/logout');
    if (error.response?.status === 401 && original && !original._retry && !isAuth) {
      original._retry = true;
      refreshPromise ??= requestRefresh().finally(() => {
        refreshPromise = null;
      });
      const refreshed = await refreshPromise;
      if (!refreshed?.accessToken) return Promise.reject(error);
      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${refreshed.accessToken}`;
      return api(original);
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.error;
    if (typeof message === 'string') return message;
    if (!error.response) return 'Нет соединения с сервером';
  }
  return 'Не удалось выполнить запрос';
}

export function applyApiErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, notify: (message: string) => void) {
  if (axios.isAxiosError(error)) {
    const errors = error.response?.data?.errors as Record<string, string> | undefined;
    if (errors) {
      Object.entries(errors).forEach(([key, message]) => {
        setError(key as Path<T>, { type: 'server', message });
      });
    }
  }
  notify(getErrorMessage(error));
}
