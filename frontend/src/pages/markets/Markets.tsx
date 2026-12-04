import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import Icon from '../../components/ui/Icon';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';
import { listMarketTags } from '../../api/marketTagsApi';
import MarketCard, { MarketCardSkeleton, isOpen } from '../../components/markets/MarketCard';
import { FeaturedHero, RailList, cardFromPin, useMovers } from '../../components/markets/FeaturedHero';
import { useMarketFeed } from '../../components/markets/useMarketFeed';
import { formatRelative } from '../../utils/format';
import { attachTagsToPins, defaultDiscoveryLayout, normalizeDiscoveryLayout, slugTitle, sortBySortOrder } from './discovery';
import type { QueryFunctionContext } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { DiscoveryLayout, MarketTag, MarketTagsResponse } from '../../api/types';
import type { MarketCard as Card } from '../../components/markets/useMarketFeed';

// The sort select's options are the SORTS keys.
type SortKey = 'newest' | 'volume' | 'closing';
type TopicLink = { slug: string; label: string };

const STATUS_OPTIONS = [
  { value: 'active', label: 'Open' },
  { value: 'closed', label: 'Closed' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'all', label: 'All' },
];

// A card without createdAt sorts as an invalid date, as it did before typing.
const SORTS: Record<SortKey, { label: string; fn: (a: Card, b: Card) => number }> = {
  newest: { label: 'Newest', fn: (a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime() },
  volume: { label: 'Most traded', fn: (a, b) => b.volume - a.volume },
  closing: { label: 'Closing soon', fn: (a, b) => new Date(a.closes || 8.64e15).getTime() - new Date(b.closes || 8.64e15).getTime() },
};

const NO_TAGS: Record<string, MarketTag> = {};
const tagsToMap = (r: MarketTagsResponse) => Object.fromEntries((r.tags || []).filter((t) => t.slug).map((t) => [t.slug, t]));

const useTagsBySlug = () => {
  const { data } = useQuery({ queryKey: queryKeys.marketTags(), queryFn: () => listMarketTags(), select: tagsToMap, staleTime: 5 * 60_000 });
  return data ?? NO_TAGS;
};

const layoutQuery = (slug: string, enabled = true) => ({
  queryKey: queryKeys.discoveryLayout(slug),
  queryFn: ({ signal }: QueryFunctionContext) => getJson<DiscoveryLayout>(`/v0/content/market-discovery/${slug}`, { signal, fallbackMessage: 'Failed to load market discovery layout' }),
  staleTime: 5 * 60_000,
  enabled,
});

const NO_TOPICS: ReturnType<typeof attachTagsToPins<MarketTag>> = [];

// Until the CMS copy arrives (or if it fails) the page uses the topic's fallback, never the previous topic's copy.
// The topic tabs come from the top-level layout, so they stay put while a topic's own layout loads.
const useDiscoveryLayout = (topicSlug: string, tagsBySlug: Record<string, MarketTag>) => {
  const page = useQuery(layoutQuery(topicSlug || 'markets'));
  const top = useQuery(layoutQuery('markets', Boolean(topicSlug)));
  const nav = topicSlug ? top : page;
  const topics = useMemo(() => {
    if (nav.isPending) return NO_TOPICS;
    const layout = normalizeDiscoveryLayout(nav.data || {}, {});
    return layout.featuredTopicsEnabled
      ? attachTagsToPins(layout.pins || [], tagsBySlug).filter((p) => p.pinType === 'discovery_page' && p.targetPageSlug)
      : NO_TOPICS;
  }, [nav.isPending, nav.data, tagsBySlug]);
  const layout = useMemo(() => {
    const fallback = topicSlug
      ? { title: slugTitle(topicSlug), primaryTagSlug: topicSlug, searchScope: 'tag', featuredMarketsEnabled: true }
      : {};
    if (page.isPending) return topicSlug ? normalizeDiscoveryLayout({}, fallback) : defaultDiscoveryLayout;
    const loaded = normalizeDiscoveryLayout(page.data || {}, fallback);
    return { ...loaded, pins: sortBySortOrder(loaded.pins || []) };
  }, [page.isPending, page.data, topicSlug]);
  return useMemo(() => ({ layout, topics }), [layout, topics]);
};

const TopicTabs = ({ topics, current }: { topics: TopicLink[]; current: string }) => {
  const tab = (active: boolean) =>
    `relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap py-3 text-[0.9375rem] font-medium transition-colors duration-fast ${
      active ? 'text-fg after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-fg' : 'text-fg-muted hover:text-fg'
    }`;
  return (
    <nav aria-label='Topics' className='-mx-4 mb-6 border-b border-border-subtle px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8'>
      <ul className='flex gap-6 overflow-x-auto [scrollbar-width:none]'>
        <li>
          <Link to='/markets' aria-current={!current ? 'page' : undefined} className={tab(!current)}>
            <Icon name='flame' size={15} className='text-accent-fg' />
            All markets
          </Link>
        </li>
        {topics.map((t) => (
          <li key={t.slug}>
            <Link to={`/markets/topic/${t.slug}`} aria-current={current === t.slug ? 'page' : undefined} className={`${tab(current === t.slug)} max-w-[14rem]`} title={t.label}>
              <span className='truncate'>{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

const StatusTabs = ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
  <div role='group' aria-label='Market status' className='inline-flex rounded-full bg-surface-2 p-1'>
    {STATUS_OPTIONS.map((o) => (
      <button
        key={o.value}
        type='button'
        aria-pressed={value === o.value}
        onClick={() => onChange(o.value)}
        className={`h-8 rounded-full px-3.5 text-body-sm font-semibold transition-colors duration-fast ${value === o.value ? 'bg-surface-1 text-fg shadow-sm' : 'text-fg-muted hover:text-fg'}`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

const Grid = ({ children }: { children?: ReactNode }) => <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>{children}</div>;

function Markets() {
  const { slug: topicSlug = '' } = useParams<{ slug?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(location.search).get('q') || '';
  const tagsBySlug = useTagsBySlug();
  const { layout, topics: topicPins } = useDiscoveryLayout(topicSlug, tagsBySlug);
  const [status, setStatus] = useState('active');
  const [sort, setSort] = useState<SortKey>('newest');
  const tagScope = topicSlug || (layout.searchScope === 'tag' ? layout.primaryTagSlug : '');
  const feed = useMarketFeed({ status, tagSlug: tagScope, discoverySlug: topicSlug || 'markets', query });
  const sentinelRef = useRef<HTMLDivElement>(null);

  const cards = useMemo(() => [...feed.cards].sort(SORTS[sort].fn), [feed.cards, sort]);

  // Topic tabs come from the admin's pinned discovery pages; without any, from the tags in view.
  const topics = useMemo(() => {
    if (topicPins.length) {
      // Topic pins are filtered to those with a target page.
      const pinned: TopicLink[] = topicPins.map((p) => ({ slug: p.targetPageSlug!, label: p.label || p.tag?.displayName || slugTitle(p.targetPageSlug) }));
      if (topicSlug && !pinned.some((t) => t.slug === topicSlug)) pinned.push({ slug: topicSlug, label: tagsBySlug[topicSlug]?.displayName || slugTitle(topicSlug) });
      return pinned;
    }
    const seen = new Map<string, TopicLink>();
    feed.cards.forEach((c) => c.topic.slug && !seen.has(c.topic.slug) && seen.set(c.topic.slug, { slug: c.topic.slug, label: c.topic.label }));
    if (topicSlug && !seen.has(topicSlug)) seen.set(topicSlug, { slug: topicSlug, label: tagsBySlug[topicSlug]?.displayName || slugTitle(topicSlug) });
    return [...seen.values()];
  }, [topicPins, feed.cards, topicSlug, tagsBySlug]);

  // Pin details can lag the feed's read model; the feed's copy of a pinned market is the fresher one.
  const pinnedCards = useMemo(() => {
    if (!layout.featuredMarketsEnabled) return [];
    const byKey = new Map(feed.cards.map((c) => [c.key, c]));
    // The filter drops pins whose details carry no market.
    return (feed.pinned.map(cardFromPin).filter(Boolean) as Card[]).map((c) => byKey.get(c.key) || c);
  }, [feed.pinned, feed.cards, layout.featuredMarketsEnabled]);
  const featured = useMemo(() => {
    if (pinnedCards.length) return pinnedCards;
    return [...feed.cards].filter((c) => isOpen(c.market)).sort(SORTS.volume.fn).slice(0, 5);
  }, [pinnedCards, feed.cards]);
  const movers = useMovers(feed.cards);
  const closing = useMemo(
    // The filter keeps only cards with a close date.
    () => feed.cards.filter((c) => isOpen(c.market) && c.closes).sort(SORTS.closing.fn).slice(0, 3).map((card) => ({ card, value: formatRelative(card.closes!) })),
    [feed.cards],
  );

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !feed.hasMore) return undefined;
    const io = new IntersectionObserver((e) => e[0]?.isIntersecting && feed.loadMore(), { rootMargin: '400px' });
    io.observe(node);
    return () => io.disconnect();
  }, [feed.hasMore, feed.loadMore, cards.length]);

  const setQuery = (q: string) => navigate(q.trim() ? `${location.pathname}?q=${encodeURIComponent(q)}` : location.pathname, { replace: true });
  const showHero = !query && status === 'active' && featured.length > 0;
  const cmsTitle = layout.title && layout.title !== defaultDiscoveryLayout.title ? layout.title : '';
  // status is always one of STATUS_OPTIONS.
  const statusTitle = status === 'active' ? 'All markets' : `${STATUS_OPTIONS.find((o) => o.value === status)!.label} markets`;
  const title = query ? `Results for “${query}”` : topicSlug ? layout.title || slugTitle(topicSlug) : status === 'active' && cmsTitle ? cmsTitle : statusTitle;

  return (
    <div className='-mt-5 md:-mt-8'>
      <TopicTabs topics={topics} current={topicSlug} />

      <div className='relative mb-5 md:hidden' role='search'>
        <label htmlFor='markets-search' className='sr-only'>Search markets</label>
        <Icon name='search' size={18} className='pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted' />
        <input
          id='markets-search'
          type='search'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search markets'
          className='h-12 w-full rounded-full border border-transparent bg-surface-2 pl-11 pr-4 text-body text-fg placeholder:text-fg-muted focus:border-border-strong focus:outline-none'
        />
      </div>

      {!query && layout.description && <p className='mb-6 max-w-prose text-body text-fg-secondary wrap-anywhere'>{layout.description}</p>}

      {showHero && (
        <div className='mb-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_22.5rem]'>
          <FeaturedHero cards={featured} label={pinnedCards.length ? 'Featured' : 'Most traded'} />
          <div className='hidden flex-col gap-5 lg:flex'>
            <RailList title='Biggest movers' icon='bolt' rows={movers} empty='No price moves in the last week.' />
            <RailList title='Closing soon' icon='clock' rows={closing} empty='No open markets with a close date.' />
          </div>
        </div>
      )}

      <section aria-labelledby='market-grid-title'>
        <div className='mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3'>
          <div className='min-w-0'>
            <h1 id='market-grid-title' className='text-[1.5rem] font-bold tracking-[-0.02em] text-fg'>{title}</h1>
            {!feed.loading && (
              <p className='text-body-sm text-fg-muted' aria-live='polite'>
                {query && cards.length === 0 && feed.fallback.length
                  ? `No ${status === 'all' ? '' : `${STATUS_OPTIONS.find((o) => o.value === status)!.label.toLowerCase()} `}markets match`
                  : cards.length === 1 ? '1 market' : `${cards.length}${feed.hasMore ? '+' : ''} markets`}
              </p>
            )}
          </div>
          <div className='flex flex-wrap items-center gap-3'>
            <StatusTabs value={status} onChange={setStatus} />
            <label className='relative'>
              <span className='sr-only'>Sort by</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className='h-10 appearance-none rounded-full border border-border-subtle bg-surface-1 pl-4 pr-9 text-body-sm font-semibold text-fg hover:border-border-strong focus:outline-none'
              >
                {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
              </select>
              <Icon name='chevronDown' size={16} className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted' />
            </label>
          </div>
        </div>

        {feed.loading ? (
          <Grid>{Array.from({ length: 8 }, (_, k) => <MarketCardSkeleton key={k} />)}</Grid>
        ) : feed.error ? (
          <div className='rounded-2xl border border-border-subtle bg-surface-1 px-6 py-12 text-center'>
            <p className='text-body font-semibold text-fg'>Markets could not be loaded</p>
            <p className='mt-1 text-body-sm text-fg-secondary'>Check your connection and reload the page.</p>
          </div>
        ) : cards.length === 0 && !feed.fallback.length ? (
          <div className='rounded-2xl border border-dashed border-border-subtle px-6 py-14 text-center'>
            <p className='text-body font-semibold text-fg'>{query ? 'No markets match your search' : 'No markets here yet'}</p>
            <p className='mt-1 text-body-sm text-fg-secondary'>{query ? 'Try fewer words, or search all statuses.' : 'New markets appear here once they are published.'}</p>
          </div>
        ) : (
          cards.length > 0 && <Grid>{cards.map((card) => <MarketCard key={card.key} card={card} />)}</Grid>
        )}

        {query && feed.fallback.length > 0 && (
          <div className={cards.length ? 'mt-10' : 'mt-2'}>
            <h2 className='mb-4 text-[1.125rem] font-bold text-fg'>Matches in other statuses</h2>
            <Grid>{feed.fallback.map((card) => <MarketCard key={card.key} card={card} />)}</Grid>
          </div>
        )}

        {cards.length > 0 && (
          <div ref={sentinelRef} className='py-8 text-center text-caption text-fg-muted' aria-live='polite'>
            {feed.loadingMore ? 'Loading more markets…' : !feed.hasMore && !query && cards.length > 8 ? 'You have reached the end of the list.' : ''}
          </div>
        )}
      </section>
    </div>
  );
}

export default Markets;
