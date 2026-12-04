import type { Market, MarketOverview, MarketTag } from '../api/types';

export interface ChildResolution {
  marketId?: number;
  answerLabel: string;
  isResolved: boolean;
  // Missing for a group answer whose market overview did not load.
  resolutionResult?: string;
}

// List rows as the feeds hand them over. The helpers also read `marketId`, per-market counts and
// probabilities on the market itself as fallbacks; the current backend sends none of them there.
export interface LooseMarket extends Omit<Partial<Market>, 'groupChildResolutions' | 'tags'> {
  marketId?: number;
  numUsers?: number;
  totalVolume?: number;
  marketDust?: number;
  lastProbability?: number;
  initialProbability?: number;
  tags?: Array<Partial<MarketTag> | null | undefined>;
  groupChildResolutions?: Array<ChildResolution | null | undefined>;
}

export interface MarketRow extends Partial<Omit<MarketOverview, 'market'>> {
  market?: LooseMarket;
}

export interface GroupedMarketRow extends MarketRow {
  numUsers: number;
  totalVolume: number;
  marketDust: number;
}

export interface GroupedResolutionSummary {
  isResolved: true;
  yesAnswers: string[];
  naResolved?: true;
  label: string;
  className: string;
}

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const uniqueTagsBySlug = (tags: LooseMarket['tags'] = []) => {
  const seen = new Set<string | number>();
  return tags.filter((tag) => {
    const key = tag?.slug || tag?.id || tag?.displayName;
    if (!key || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
};

const normalizeResolution = (value: unknown) => String(value || '').trim().toUpperCase();

const childResolutionFromMarket = (market: LooseMarket = {}): ChildResolution => ({
  marketId: market.id || market.marketId,
  answerLabel: market.marketGroup?.answerLabel || market.questionTitle || `Market #${market.id || market.marketId}`,
  isResolved: Boolean(market.isResolved),
  resolutionResult: normalizeResolution(market.resolutionResult),
});

export const summarizeGroupedResolutions = (items: Array<ChildResolution | null | undefined> = []): GroupedResolutionSummary | null => {
  // The filter drops empty entries.
  const children = items.filter(Boolean) as ChildResolution[];
  const isResolved = children.length > 0 && children.every((item) => Boolean(item.isResolved));
  if (!isResolved) {
    return null;
  }

  const yesAnswers = children
    .filter((item) => normalizeResolution(item.resolutionResult) === 'YES')
    .map((item) => item.answerLabel)
    .filter(Boolean);
  const naAnswers = children
    .filter((item) => normalizeResolution(item.resolutionResult) === 'N/A')
    .map((item) => item.answerLabel)
    .filter(Boolean);

  if (naAnswers.length === children.length) {
    return {
      isResolved: true,
      yesAnswers: [],
      naResolved: true,
      label: 'Resolved: N/A',
      className: 'text-fg-secondary',
    };
  }

  if (!yesAnswers.length) {
    return {
      isResolved: true,
      yesAnswers,
      label: 'Resolved: no YES answers',
      className: 'text-fg-secondary',
    };
  }

  return {
    isResolved: true,
    yesAnswers,
    label: `YES: ${yesAnswers.join(', ')}`,
    className: 'text-yes',
  };
};

export const groupedMarketResolutionSummary = (marketData: MarketRow | null | undefined) => (
  summarizeGroupedResolutions(marketData?.market?.groupChildResolutions || [])
);

export const isGroupedMarketAggregate = (marketData: MarketRow | null | undefined) => (
  Boolean(marketData?.market?.isMarketGroupAggregate && marketData?.market?.marketGroup?.id)
);

export const marketDisplayRoute = (marketData: MarketRow | null | undefined) => {
  const market: LooseMarket = marketData?.market || {};
  return market.id || market.marketId ? `/markets/${market.id || market.marketId}` : '#';
};

export const marketProbabilityDisplay = (marketData: MarketRow | null | undefined) => {
  if (isGroupedMarketAggregate(marketData)) {
    return 'Group';
  }
  const probability = toNumber(marketData?.lastProbability, Number.NaN);
  return Number.isFinite(probability) ? probability.toFixed(2) : '—';
};

export const groupedMarketBadgeLabel = (marketData: MarketRow | null | undefined) => {
  const count = toNumber(marketData?.market?.marketGroup?.answerCount, 0);
  if (count <= 0) {
    return 'Grouped market';
  }
  return `${count} answers`;
};

type AggregateRow = GroupedMarketRow & { market: LooseMarket };

export const groupMarketRows = (marketRows: Array<MarketRow | null | undefined> = []): GroupedMarketRow[] => {
  const groupedRows: GroupedMarketRow[] = [];
  const groupsById = new Map<number, AggregateRow>();

  marketRows.forEach((row) => {
    const market: LooseMarket = row?.market || {};
    const rowNumUsers = toNumber(row?.numUsers ?? market.numUsers);
    const rowTotalVolume = toNumber(row?.totalVolume ?? market.totalVolume);
    const rowMarketDust = toNumber(row?.marketDust ?? market.marketDust);
    const childResolution = childResolutionFromMarket(market);
    const group = market.marketGroup;
    if (market.isMarketGroupAggregate && group?.id) {
      groupedRows.push({
        ...row,
        market: {
          ...market,
          groupChildMarketIds: market.groupChildMarketIds || [],
          groupChildResolutions: market.groupChildResolutions || [],
          isMarketGroupAggregate: true,
        },
        numUsers: rowNumUsers,
        totalVolume: rowTotalVolume,
        marketDust: rowMarketDust,
      });
      return;
    }
    if (!group?.id) {
      groupedRows.push({
        ...row,
        numUsers: rowNumUsers,
        totalVolume: rowTotalVolume,
        marketDust: rowMarketDust,
      });
      return;
    }

    const existing = groupsById.get(group.id);
    if (!existing) {
      const aggregate: AggregateRow = {
        ...row,
        market: {
          ...market,
          id: market.id,
          questionTitle: group.questionTitle || market.questionTitle,
          marketGroup: group,
          isMarketGroupAggregate: true,
          // The filter drops a missing id.
          groupChildMarketIds: [market.id || market.marketId].filter(Boolean) as number[],
          groupChildResolutions: [childResolution],
        },
        numUsers: rowNumUsers,
        totalVolume: rowTotalVolume,
        marketDust: rowMarketDust,
      };
      groupsById.set(group.id, aggregate);
      groupedRows.push(aggregate);
      return;
    }

    existing.market.groupChildMarketIds = [
      ...(existing.market.groupChildMarketIds || []),
      market.id || market.marketId,
    ].filter(Boolean) as number[];
    existing.market.groupChildResolutions = [
      ...(existing.market.groupChildResolutions || []),
      childResolution,
    ];
    existing.market.tags = uniqueTagsBySlug([...(existing.market.tags || []), ...(market.tags || [])]);
    existing.market.isResolved = Boolean(summarizeGroupedResolutions(existing.market.groupChildResolutions));
    existing.numUsers = Math.max(toNumber(existing.numUsers), rowNumUsers);
    existing.totalVolume = toNumber(existing.totalVolume) + rowTotalVolume;
    existing.marketDust = toNumber(existing.marketDust) + rowMarketDust;
  });

  groupedRows.forEach((row) => {
    if (row?.market?.isMarketGroupAggregate) {
      row.market.isResolved = Boolean(summarizeGroupedResolutions(row.market.groupChildResolutions || []));
    }
  });

  return groupedRows;
};
