import { apiRequest } from './httpClient';

// GET for query functions. TanStack dedupes and cancels on its own, so the httpClient's shared in-flight
// promise is skipped: otherwise one observer's abort would cancel the request for every other caller.
export const getJson = (path, { signal, token, fallbackMessage, reasonMessages } = {}) =>
  apiRequest(path, {
    signal,
    dedupe: false,
    authenticated: Boolean(token),
    authToken: token || undefined,
    fallbackMessage,
    reasonMessages,
  });
