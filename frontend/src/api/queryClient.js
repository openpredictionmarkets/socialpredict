import { QueryClient } from '@tanstack/react-query';

export const isRateLimited = (error) => error?.status === 429 || error?.reason === 'RATE_LIMITED';

// Only rate limits and dropped connections are worth retrying; a 4xx/5xx will fail the same way again.
const shouldRetry = (failureCount, error) => failureCount < 2 && (isRateLimited(error) || error instanceof TypeError);

const retryDelay = (attempt, error) => (error?.retryAfter > 0 ? error.retryAfter * 1000 : 1200 * (attempt + 1));

export const createQueryClient = (overrides = {}) =>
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
