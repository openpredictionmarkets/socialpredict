import type { LifecycleRow } from '../../profile/MarketLifecycleTable';
import type { ApiError } from '../../../../api/types';

export const reviewPageSize = 20;

const adminReviewRetryDelayMs = 1200;

const isRateLimitError = (err: ApiError | null | undefined) => err?.status === 429 || err?.reason === 'RATE_LIMITED';

const wait = (ms: number) => new Promise((resolve) => {
  window.setTimeout(resolve, ms);
});

export const withAdminReviewRateLimitRetry = async <T,>(request: () => Promise<T>, retries = 1): Promise<T> => {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await request();
    } catch (err) {
      if (!isRateLimitError(err as ApiError) || attempt === retries) {
        throw err;
      }
      await wait(adminReviewRetryDelayMs);
    }
  }
  // Unreachable: the last attempt returns or throws.
  return null as never;
};

// Group rows always carry their group link.
export const reviewRowKey = (market: LifecycleRow) => (
  market?.rowKey || (market?.isMarketGroup ? `group:${market.marketGroup!.id}` : `market:${market.id}`)
);
