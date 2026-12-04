import { API_URL } from '../config';
import {
  getApiErrorMessage,
  parseApiResponseText,
  unwrapApiResponse,
  type ReasonMessages,
} from '../utils/apiResponse';
import { authStorage } from './authStorage';
import type { ApiError } from './types';

type HeaderMap = Record<string, string>;
// The error fields read from a failed response; the body may be any JSON value.
type FailureBody = { reason?: string; details?: Record<string, unknown> } | null | undefined;

export interface ApiRequestOptions extends Omit<RequestInit, 'headers'> {
  headers?: HeaderMap;
  reasonMessages?: ReasonMessages;
  fallbackMessage?: string;
  // Return the { ok, result } envelope's result (default) or the raw body.
  unwrap?: boolean;
  authenticated?: boolean;
  authToken?: string | null;
  // Share one in-flight GET between identical callers (default).
  dedupe?: boolean;
}

const buildUrl = (path: string) => {
  if (/^https?:\/\//.test(path)) {
    return path;
  }

  return `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

const mergeHeaders = (headers: HeaderMap = {}, token: string | null) => {
  const merged: HeaderMap = { ...headers };
  if (token) {
    merged.Authorization = `Bearer ${token}`;
  }
  return merged;
};

const inflightGetRequests = new Map<string, Promise<unknown>>();

const requestDedupeKey = ({ url, token, headers }: { url: string; token: string | null; headers: HeaderMap }) => {
  const headerEntries = Object.entries(headers || {})
    .filter(([key]) => key.toLowerCase() !== 'authorization')
    .sort(([left], [right]) => left.localeCompare(right));
  return JSON.stringify({
    url,
    token: token || '',
    headers: headerEntries,
  });
};

// The body is not validated: T is the caller's statement of what the endpoint returns (see ./types).
export const apiRequest = async <T = unknown>(
  path: string,
  {
    headers,
    reasonMessages,
    fallbackMessage,
    unwrap = true,
    authenticated = false,
    authToken,
    dedupe = true,
    ...options
  }: ApiRequestOptions = {},
): Promise<T> => {
  const token = authenticated ? (authToken || authStorage.getToken()) : null;
  const method = (options.method || 'GET').toUpperCase();
  const url = buildUrl(path);
  const mergedHeaders = mergeHeaders(headers, token);

  const runRequest = async () => {
    const response = await fetch(url, {
      ...options,
      headers: mergedHeaders,
    });
    const text = await response.text();
    const data = parseApiResponseText(text);

    if (!response.ok) {
      const error: ApiError = new Error(getApiErrorMessage(response, data, fallbackMessage, reasonMessages));
      error.status = response.status;
      error.retryAfter = Number(response.headers.get('Retry-After')) || 0;
      error.reason = (data as FailureBody)?.reason || '';
      error.details = (data as FailureBody)?.details || null;
      error.payload = data;
      throw error;
    }

    return (unwrap ? unwrapApiResponse(data) : data) as T;
  };

  if (method !== 'GET' || !dedupe) {
    return runRequest();
  }

  const key = requestDedupeKey({ url, token, headers: mergedHeaders });
  if (inflightGetRequests.has(key)) {
    return inflightGetRequests.get(key) as Promise<T>;
  }

  const promise = runRequest().finally(() => {
    inflightGetRequests.delete(key);
  });
  inflightGetRequests.set(key, promise);
  return promise;
};

export const authenticatedApiRequest = <T = unknown>(path: string, options: ApiRequestOptions = {}) => apiRequest<T>(path, {
  ...options,
  authenticated: true,
});
