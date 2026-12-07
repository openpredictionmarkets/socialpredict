import { apiRequest } from './httpClient';
import type { ReasonMessages } from '../utils/apiResponse';

interface GetJsonOptions {
  signal?: AbortSignal;
  token?: string | null;
  fallbackMessage?: string;
  reasonMessages?: ReasonMessages;
}

// GET for query functions. TanStack dedupes and cancels on its own, so the httpClient's shared in-flight
// promise is skipped: otherwise one observer's abort would cancel the request for every other caller.
export const getJson = <T = unknown>(path: string, { signal, token, fallbackMessage, reasonMessages }: GetJsonOptions = {}) =>
  apiRequest<T>(path, {
    signal,
    dedupe: false,
    authenticated: Boolean(token),
    authToken: token || undefined,
    fallbackMessage,
    reasonMessages,
  });
