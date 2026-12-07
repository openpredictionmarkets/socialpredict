import { QueryClient, type DefaultOptions } from '@tanstack/react-query';
import type { ApiError } from './types';

// Query and mutation errors come from httpClient (or backgroundFetch), so hooks see `status`/`reason` without casts.
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError;
  }
}

export const isRateLimited = (error: ApiError | null | undefined) => error?.status === 429 || error?.reason === 'RATE_LIMITED';

// Only rate limits and dropped connections are worth retrying; a 4xx/5xx will fail the same way again.
const shouldRetry = (failureCount: number, error: ApiError) => failureCount < 2 && (isRateLimited(error) || error instanceof TypeError);

// A missing retryAfter compares false, so the ! only lets the comparison typecheck.
const retryDelay = (attempt: number, error: ApiError) => (error?.retryAfter! > 0 ? error.retryAfter! * 1000 : 1200 * (attempt + 1));

export const createQueryClient = (overrides: DefaultOptions = {}) =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: shouldRetry,
        retryDelay,
        ...overrides.queries,
      },
      mutations: { retry: false, ...overrides.mutations },
    },
  });

export const queryClient = createQueryClient();
