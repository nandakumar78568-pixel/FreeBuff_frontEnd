import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import type { ProblemDetail, TokenResponse } from '@/types/api';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';

export class ApiError extends Error {
  status: number;
  title: string;
  detail: string;
  type?: string;
  traceId?: string;

  constructor(status: number, title: string, detail: string, type?: string, traceId?: string) {
    super(detail || title);
    this.name = 'ApiError';
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.type = type;
    this.traceId = traceId;
  }
}

// In-memory access token storage (refresh token lives in an HttpOnly cookie set by Spring Boot).
let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setOnUnauthorized(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export function parseApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<ProblemDetail>;
    const status = axiosErr.response?.status ?? 0;
    const data = axiosErr.response?.data;
    const headerTrace = axiosErr.response?.headers?.['x-trace-id'] as string | undefined;

    if (status === 0) {
      return new ApiError(
        0,
        'Backend unreachable',
        'Could not connect to the College DocVerify API. Confirm the Spring Boot Core API is running and VITE_API_BASE_URL is configured.',
      );
    }

    if (data && typeof data === 'object') {
      return new ApiError(
        status,
        data.title || axiosErr.message || `Request failed (${status})`,
        data.detail || data.title || `The server returned status ${status}.`,
        data.type,
        data.traceId || headerTrace,
      );
    }

    return new ApiError(
      status,
      axiosErr.response?.statusText || `HTTP ${status}`,
      axiosErr.message || `The server returned status ${status}.`,
      undefined,
      headerTrace,
    );
  }
  if (error instanceof Error) {
    return new ApiError(0, 'Unexpected error', error.message);
  }
  return new ApiError(0, 'Unexpected error', 'An unknown error occurred.');
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = axios
      .put<TokenResponse>(`${BASE_URL}/api/v1/auth/session`, undefined, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      })
      .then((res) => {
        const token = res.data.accessToken;
        setAccessToken(token);
        return token;
      })
      .catch(() => {
        setAccessToken(null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 25000,
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken && !config.url?.startsWith('/api/v1/public/') && !config.url?.startsWith('/api/v1/auth/')) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;
    const url = original?.url ?? '';

    const shouldAttemptRefresh =
      status === 401 &&
      original &&
      !original._retry &&
      !url.includes('/api/v1/auth/') &&
      !url.includes('/api/v1/public/');

    if (shouldAttemptRefresh) {
      original._retry = true;
      const renewed = await refreshAccessToken();
      if (renewed) {
        original.headers.Authorization = `Bearer ${renewed}`;
        return apiClient(original);
      }
      if (onUnauthorized) onUnauthorized();
    }

    return Promise.reject(parseApiError(error));
  },
);

export { refreshAccessToken, BASE_URL };
