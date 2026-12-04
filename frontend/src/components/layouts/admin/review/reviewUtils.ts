import type { LifecycleRow } from '../../profile/MarketLifecycleTable';

export const reviewPageSize = 20;

// Group rows always carry their group link.
export const reviewRowKey = (market: LifecycleRow) => (
  market?.rowKey || (market?.isMarketGroup ? `group:${market.marketGroup!.id}` : `market:${market.id}`)
);
