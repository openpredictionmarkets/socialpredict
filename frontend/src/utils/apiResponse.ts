// The backend wraps newer endpoints in { ok, result } and leaves older ones bare; this accepts both.
export const unwrapApiResponse = (payload: unknown): unknown => {
  if (payload && typeof payload === 'object' && 'ok' in payload) {
    if (payload.ok === false) {
      throw new Error((payload as ErrorPayload).message || (payload as ErrorPayload).reason || 'Request failed');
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
type MaybeErrorPayload = ErrorPayload | null | undefined;

export const getApiErrorMessage = (
  response: Pick<Response, 'status'>,
  payload: unknown,
  fallbackMessage?: string,
  reasonMessages: ReasonMessages = {},
): string => {
  // Optional chaining reads undefined from a string payload, so the casts only name the possible fields;
  // each ! follows the truthiness check on the same field.
  if ((payload as MaybeErrorPayload)?.reason && reasonMessages[(payload as ErrorPayload).reason!]) {
    return reasonMessages[(payload as ErrorPayload).reason!];
  }

  if ((payload as MaybeErrorPayload)?.message) {
    return (payload as ErrorPayload).message!;
  }

  if ((payload as MaybeErrorPayload)?.error) {
    return (payload as ErrorPayload).error!;
  }

  if (typeof payload === 'string' && payload.trim()) {
    return payload;
  }

  return fallbackMessage || `Request failed with status ${response.status}`;
};
