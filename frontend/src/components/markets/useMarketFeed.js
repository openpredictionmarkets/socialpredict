import { useCallback, useEffect, useRef, useState } from 'react';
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

/**
 * Markets for a discovery page: paginated read-model rows, or search results when `query` is set.
 * Returns cards plus the admin-pinned markets for the page.
 */
export const useMarketFeed = ({ status = 'active', tagSlug = '', discoverySlug = 'markets', query = '' }) => {
  const [state, setState] = useState({ loading: true, error: '', cards: [], pinned: [], total: null, hasMore: false, loadingMore: false, fallback: [] });
  const offsetRef = useRef(0);
  const busyRef = useRef(false);
  // Bumped whenever the filters change, so a page that was loading for the old filters is dropped.
  const generationRef = useRef(0);

  const loadPage = useCallback(async (offset, signal) => {
    const params = new URLSearchParams({ limit: String(FEED_PAGE_SIZE), offset: String(offset) });
    if (status && status !== 'all') params.set('status', status);
    if (tagSlug) params.set('tagSlug', tagSlug);
    const res = await fetch(`${API_URL}/v0/read/market-discovery/${encodeURIComponent(discoverySlug || 'markets')}?${params}`, { signal });
    if (!res.ok) throw new Error('Markets could not be loaded');
    return unwrap(await res.json());
  }, [status, tagSlug, discoverySlug]);

  useEffect(() => {
    const controller = new AbortController();
    generationRef.current += 1;
    offsetRef.current = 0;
    setState((s) => ({ ...s, loading: true, error: '' }));
    const run = async () => {
      try {
        if (query.trim()) {
          const body = unwrap(await searchMarkets(query, status, 50, { tagSlug }));
          if (controller.signal.aborted) return;
          setState({
            loading: false,
            error: '',
            cards: rowsToCards(body.primaryResults || []),
            fallback: rowsToCards(body.fallbackResults || []),
            pinned: [],
            total: num(body.primaryCount, null),
            hasMore: false,
            loadingMore: false,
          });
          return;
        }
        const page = await loadPage(0, controller.signal);
        const rows = Array.isArray(page.markets) ? page.markets : [];
        offsetRef.current = rows.length;
        setState({
          loading: false,
          error: '',
          cards: rowsToCards(rows),
          fallback: [],
          pinned: (page.pinnedMarkets || []).map((p) => ({ pin: p.pin, details: p.details })),
          total: num(page.total, null),
          hasMore: hasMoreAfter(rows.length, page.total, rows.length),
          loadingMore: false,
        });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setState((s) => ({ ...s, loading: false, error: err.message || 'Markets could not be loaded' }));
      }
    };
    const timer = setTimeout(run, query ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadPage, query, status, tagSlug]);

  const loadMore = useCallback(async () => {
    if (busyRef.current || !state.hasMore) return;
    busyRef.current = true;
    const generation = generationRef.current;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const page = await loadPage(offsetRef.current);
      if (generation !== generationRef.current) return;
      const rows = Array.isArray(page.markets) ? page.markets : [];
      offsetRef.current += rows.length;
      setState((s) => {
        const seen = new Set(s.cards.map((c) => c.key));
        return {
          ...s,
          cards: [...s.cards, ...rowsToCards(rows).filter((c) => !seen.has(c.key))],
          hasMore: hasMoreAfter(offsetRef.current, page.total, rows.length),
          loadingMore: false,
        };
      });
    } catch {
      if (generation === generationRef.current) setState((s) => ({ ...s, loadingMore: false, hasMore: false }));
    } finally {
      busyRef.current = false;
    }
  }, [loadPage, state.hasMore]);

  return { ...state, loadMore };
};

// --- Market groups: one request returns every answer with its current chance and history. ---
const groupCache = new Map();

export const fetchGroup = (groupId) => {
  if (!groupCache.has(groupId)) {
    groupCache.set(
      groupId,
      backgroundJson(`${API_URL}/v0/market-groups/${groupId}`)
        .then((body) => {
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
        })
        .catch(() => {
          groupCache.delete(groupId);
          return null;
        }),
    );
  }
  return groupCache.get(groupId);
};

export const invalidateGroup = (groupId) => groupCache.delete(groupId);

export const useGroup = (groupId, enabled = true) => {
  const [group, setGroup] = useState(null);
  useEffect(() => {
    if (!enabled || !groupId) return undefined;
    let live = true;
    fetchGroup(groupId).then((g) => live && setGroup(g));
    return () => {
      live = false;
    };
  }, [groupId, enabled]);
  return group;
};
