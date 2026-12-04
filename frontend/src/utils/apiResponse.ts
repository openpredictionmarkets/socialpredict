// The backend wraps newer endpoints in { ok, result } and leaves older ones bare; this accepts both.
export const unwrapApiResponse = (payload: unknown): unknown => {
  if (payload && typeof payload === 'object' && 'ok' in payload) {
    if (payload.ok === false) {
      const failure = payload as { message?: string; reason?: string };
      throw new Error(failure.message || failure.reason || 'Request failed');
    }

    if (payload.ok === true && 'result' in payload) {
      return payload.result;
    }
  }

  return payload;
};

export const parseApiResponseText = (text: string): unknown => {
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
};

export type ReasonMessages = Record<string, string>;

// Error payloads are untyped: the backend's envelope ({ reason, message }) or an older { error } body.
interface ErrorPayload {
  reason?: string;
  message?: string;
  error?: string;
}

export const getApiErrorMessage = (
  response: Pick<Response, 'status'>,
  payload: unknown,
  fallbackMessage?: string,
  reasonMessages: ReasonMessages = {},
): string => {
  const body = (payload && typeof payload === 'object' ? payload : {}) as ErrorPayload;
  if (body.reason && reasonMessages[body.reason]) {
    return reasonMessages[body.reason];
  }

  if (body.message) {
    return body.message;
  }

  if (body.error) {
    return body.error;
  }

  if (typeof payload === 'string' && payload.trim()) {
    return payload;
  }

  return fallbackMessage || `Request failed with status ${response.status}`;
};
