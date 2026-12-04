import type { LifecycleRow } from '../../profile/MarketLifecycleTable';

export const maxMarketTagsPerMarket = 5;

export const marketTagSlugs = (market: LifecycleRow) => (market.tags || [])
  .map((tag) => tag.slug)
  .filter(Boolean)
  .sort();

export const sameTagSlugs = (left: string[], right: string[]) => (
  JSON.stringify([...left].sort()) === JSON.stringify([...right].sort())
);

export const reviewMarketTagTargetIds = (market: LifecycleRow) => {
  if (market?.isMarketGroup) {
    return Array.from(new Set(
      (market.childMarkets || [])
        .map((child) => child.id)
        .filter(Boolean),
    ));
  }
  return market?.id ? [market.id] : [];
};
