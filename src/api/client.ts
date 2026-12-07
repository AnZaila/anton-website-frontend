import axios from 'axios';

import { localeOf, translateError } from '../i18n';
import { getToken, setToken } from '../store/auth';

const origin = import.meta.env.VITE_API_ORIGIN ?? '';

export const api = axios.create({
  baseURL: origin ? `${origin}/api` : '/api',
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && getToken()) {
      const url = error.config?.url ?? '';
      if (!url.includes('/auth/login')) setToken(null);
    }
    return Promise.reject(error);
  },
);

export async function getJson<T>(url: string): Promise<T> {
  const { data } = await api.get<T>(url);
  return data;
}

export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  const { data } = await api.post<{ url: string }>('/uploads', body);
  return data.url;
}

export function mediaSrc(url: string): string {
  if (!url || url.startsWith('http')) return url;
  return `${origin}${url}`;
}

export function errorText(error: unknown): string {
  let message = '没有完成，再试一次。';
  if (axios.isAxiosError(error)) {
    const body = (error.response?.data as { error?: unknown } | undefined)?.error;
    if (typeof body === 'string') message = body;
    else if (!error.response) message = '连不上服务器。先把后端跑起来。';
  } else if (error instanceof Error && error.message) {
    message = error.message;
  }
  return translateError(message, localeOf(window.location.pathname));
}
