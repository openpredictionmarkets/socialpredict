import type { MarketDetails, MarketOverview } from '../../../api/types';

// A search row; the top-level id and title are read as fallbacks, though search rows don't send them.
export type PinOverview = MarketOverview & { questionTitle?: string; id?: number; marketId?: number };

export const marketOverviewTitle = (overview: PinOverview) => (
  overview?.market?.marketGroup?.questionTitle
  || overview?.market?.questionTitle
  || overview?.questionTitle
  || `Market #${overview?.market?.id || overview?.id || 'unknown'}`
);

export const marketOverviewId = (overview: PinOverview) => overview?.market?.id || overview?.id || overview?.marketId || 0;

const marketOverviewGroup = (overview: PinOverview) => overview?.market?.marketGroup || null;

export const marketOverviewDescriptor = (overview: PinOverview) => {
  const group = marketOverviewGroup(overview);
  const id = marketOverviewId(overview);
  if (group?.id) {
    const answerCount = Number(group.answerCount || 0);
    return `Grouped market #${group.id}${answerCount > 0 ? ` · ${answerCount} answers` : ''}`;
  }
  return `Active market #${id}`;
};

export const uniqueMarketPinResults = (overviews: PinOverview[] = []) => {
  const seen = new Set<string>();
  const results: PinOverview[] = [];
  overviews.forEach((overview) => {
    const group = marketOverviewGroup(overview);
    const id = marketOverviewId(overview);
    const key = group?.id ? `group:${group.id}` : `market:${id}`;
    if (!id || seen.has(key)) {
      return;
    }
    seen.add(key);
    results.push(overview);
  });
  return results;
};

export const marketDetailsSelectedTitle = (details: MarketDetails, marketId: number) => (
  details?.market?.marketGroup?.questionTitle
  || details?.market?.questionTitle
  || `Market #${marketId}`
);

export const marketDetailsSelectedDescriptor = (details: MarketDetails, marketId: number) => {
  const group = details?.market?.marketGroup;
  if (group?.id) {
    const answerCount = Number(group.answerCount || 0);
    return `Grouped market #${group.id}${answerCount > 0 ? ` · ${answerCount} answers` : ''}`;
  }
  return `Market #${marketId}`;
};
