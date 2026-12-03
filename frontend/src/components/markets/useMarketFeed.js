import { useCallback, useMemo } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { getJson } from '../../api/queryFetch';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { API_URL } from '../../config';
import { backgroundJson } from '../../api/backgroundFetch';
import { searchMarkets } from '../../api/marketsApi';
import { groupMarketRows } from '../../helpers/marketGroups';
import { topicForMarket } from './topics';
import { historyFromDetails } from './MarketKit';

// The backend caps a page at 100 rows (a larger limit silently falls back to 50); sorting applies to what is loaded.
export const FEED_PAGE_SIZE = 100;

const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export const cardFromRow = (row) => {
  const market = row?.market || {};
  const base = {
    market,
    topic: topicForMarket(market),
    closes: market.resolutionDateTime,
    createdAt: market.createdAt,
    volume: num(row.totalVolume ?? market.totalVolume),
    traders: num(row.numUsers ?? market.numUsers),
    creator: row.creator?.username || market.creatorUsername,
  };
  if (market.isMarketGroupAggregate && market.marketGroup?.id) {
    const group = market.marketGroup;
    return {
      ...base,
      kind: 'group',
      key: `g${group.id}`,
      groupId: group.id,
      href: `/markets/group/${group.id}`,
      title: group.questionTitle || market.questionTitle,
      closes: group.resolutionDateTime || market.resolutionDateTime,
      answerCount: num(group.answerCount),
      resolvedChildren: market.groupChildResolutions || [],
    };
  }
  return {
    ...base,
    kind: 'binary',
    key: `m${market.id}`,
    marketId: market.id,
    href: `/markets/${market.id}`,
    title: market.questionTitle,
    p: num(row.lastProbability ?? market.lastProbability, num(market.initialProbability, 0.5)),
  };
};

// Prefer the server's total; without one, a full page suggests there may be more.
const hasMoreAfter = (loaded, total, pageRows) => {
  const t = Number(total);
  return Number.isFinite(t) && t > 0 ? loaded < t : pageRows === FEED_PAGE_SIZE;
};

const rowsToCards = (rows) => groupMarketRows(rows.filter((r) => r?.market)).map(cardFromRow);

const unwrap = (body) => (body?.result && typeof body.result === 'object' ? body.result : body);

const rowsOf = (page) => (Array.isArray(page?.markets) ? page.markets : []);

const fetchFeedPage = ({ status, tagSlug, discoverySlug }, offset, signal) => {
  const params = new URLSearchParams({ limit: String(FEED_PAGE_SIZE), offset: String(offset) });
  if (status && status !== 'all') params.set('status', status);
  if (tagSlug) params.set('tagSlug', tagSlug);
  return getJson(`/v0/read/market-discovery/${encodeURIComponent(discoverySlug)}?${params}`, { signal, fallbackMessage: 'Markets could not be loaded' });
};

const EMPTY_FEED = { cards: [], pinned: [], total: null };

/**
 * Markets for a discovery page: paginated read-model rows, or search results when `query` is set.
 * Returns cards plus the admin-pinned markets for the page. Each filter combination is its own cached list,
 * so switching filters mid-load can never mix pages from two lists.
 */
export const useMarketFeed = ({ status = 'active', tagSlug = '', discoverySlug = 'markets', query = '' }) => {
  const term = query.trim();
  const searchTerm = useDebouncedValue(term, 250);
  const searching = Boolean(term);
  const params = { status, tagSlug, discoverySlug: discoverySlug || 'markets' };

  const pages = useInfiniteQuery({
    queryKey: queryKeys.feed(params),
    queryFn: ({ pageParam, signal }) => fetchFeedPage(params, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last, all) => {
      const loaded = all.reduce((n, page) => n + rowsOf(page).length, 0);
      return hasMoreAfter(loaded, last?.total, rowsOf(last).length) ? loaded : undefined;
    },
    enabled: !searching,
  });

  const search = useQuery({
    queryKey: queryKeys.feedSearch({ term: searchTerm, status, tagSlug }),
    queryFn: ({ signal }) => searchMarkets(searchTerm, status, 50, { tagSlug, signal }).then(unwrap),
    enabled: searching && Boolean(searchTerm),
  });

  const feed = useMemo(() => {
    if (!pages.data) return EMPTY_FEED;
    const seen = new Set();
    const cards = pages.data.pages.flatMap((page) => rowsToCards(rowsOf(page))).filter((c) => !seen.has(c.key) && seen.add(c.key));
    const first = pages.data.pages[0] || {};
    return { cards, pinned: (first.pinnedMarkets || []).map((p) => ({ pin: p.pin, details: p.details })), total: num(first.total, null) };
  }, [pages.data]);

  const results = useMemo(
    () => (search.data ? { cards: rowsToCards(search.data.primaryResults || []), fallback: rowsToCards(search.data.fallbackResults || []), total: num(search.data.primaryCount, null) } : null),
    [search.data]
  );

  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = pages;
  // A failed page ends the list instead of letting the scroll sentinel retry it in a loop.
  const hasMore = !searching && Boolean(hasNextPage) && !isFetchNextPageError;
  const loadMore = useCallback(() => {
    if (hasMore && !isFetchingNextPage) fetchNextPage();
  }, [hasMore, isFetchingNextPage, fetchNextPage]);

  if (searching) {
    return {
      loading: searchTerm !== term || search.isPending,
      error: search.isError ? search.error.message || 'Markets could not be loaded' : '',
      cards: results?.cards ?? [],
      fallback: results?.fallback ?? [],
      pinned: [],
      total: results?.total ?? null,
      hasMore: false,
      loadingMore: false,
      loadMore,
    };
  }

  return {
    loading: pages.isPending,
    error: pages.isError && !pages.data ? pages.error.message || 'Markets could not be loaded' : '',
    cards: feed.cards,
    fallback: [],
    pinned: feed.pinned,
    total: feed.total,
    hasMore,
    loadingMore: isFetchingNextPage,
    loadMore,
  };
};

// --- Market groups: one request returns every answer with its current chance and history. ---
const groupCardFromBody = (body) => {
  const data = unwrap(body);
  const answers = (data.answers || []).map((a) => {
    const changes = historyFromDetails({ probabilityChanges: a.probabilityChanges, market: { createdAt: data.group?.createdAt, initialProbability: a.probabilityChanges?.[0]?.probability } });
    return {
      marketId: a.marketId,
      label: a.answerLabel,
      p: num(a.market?.lastProbability, changes[changes.length - 1]?.p ?? 0),
      volume: num(a.market?.totalVolume),
      history: changes,
    };
  }).sort((x, y) => y.p - x.p);
  return { ...data, answers };
};

// The card preview of a group, fetched through the background queue. Callers read `isError` to stop showing skeletons.
export const useGroupCard = (groupId, enabled = true) =>
  useQuery({
    queryKey: queryKeys.groupData(groupId),
    queryFn: ({ signal }) => backgroundJson(`${API_URL}/v0/market-groups/${groupId}`, { signal }).then(unwrap),
    select: groupCardFromBody,
    enabled: Boolean(enabled && groupId),
    staleTime: 60_000,
    retry: false,
  });

export const useGroup = (groupId, enabled = true) => useGroupCard(groupId, enabled).data ?? null;
