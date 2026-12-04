import { API_URL } from '../../config';
import { unwrapApiResponse } from '../../utils/apiResponse';
import type { ApiError, Freshness } from '../../api/types';

// Reporting fetches mark a missing login so the page can offer one instead of an error.
export type ReportingError = ApiError & { loginRequired?: boolean };

const LOGIN_REQUIRED_REASON = 'INVALID_TOKEN';
const loginRequiredError = (message: string) => {
  const error: ReportingError = new Error(message);
  error.loginRequired = true;
  return error;
};

const readReportingError = async (response: Response, loginMessage: string, fallbackMessage: string) => {
  let payload: { message?: string; reason?: string } = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (response.status === 401 && payload?.reason === LOGIN_REQUIRED_REASON) {
    throw loginRequiredError(loginMessage);
  }

  const error: ReportingError = new Error(payload?.message || payload?.reason || `${fallbackMessage}: ${response.status}`);
  error.status = response.status;
  error.reason = payload?.reason;
  throw error;
};

export const fetchReporting = async <T,>(path: string, token: string | null | undefined, signal: AbortSignal, loginMessage: string, fallbackMessage: string): Promise<T> => {
  const response = await fetch(`${API_URL}${path}`, {
    signal,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!response.ok) await readReportingError(response, loginMessage, fallbackMessage);
  // Typed by the caller, as getJson is.
  return unwrapApiResponse(await response.json()) as T;
};

export const freshnessTimeLabel = (freshness: Freshness | null | undefined) => {
  if (!freshness?.generatedAt) return '';
  const generatedAt = new Date(freshness.generatedAt);
  if (Number.isNaN(generatedAt.getTime())) return '';
  return generatedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
};
