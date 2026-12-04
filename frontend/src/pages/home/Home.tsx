import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';
import Icon from '../../components/ui/Icon';
import MarketCard, { MarketCardSkeleton, isOpen } from '../../components/markets/MarketCard';
import { RailList } from '../../components/markets/FeaturedHero';
import { useMarketFeed } from '../../components/markets/useMarketFeed';
import { TopicTile, pct } from '../../components/markets/MarketKit';
import { formatRelative } from '../../utils/format';
import type { QueryFunctionContext } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { HomeContent } from '../../api/types';
import type { Topic } from '../../components/markets/topics';

export const homeContentQuery = {
  queryKey: queryKeys.homeContent(),
  queryFn: ({ signal }: QueryFunctionContext) => getJson<HomeContent>('/v0/content/home', { signal, fallbackMessage: 'Failed to load homepage content.' }),
  staleTime: 5 * 60_000,
};

// A failed load falls back to the built-in hero.
const useHomeContent = () => {
  const { data, isPending, isError } = useQuery(homeContentQuery);
  return { loading: isPending && !isError, html: data?.html || '' };
};

const SectionHead = ({ id, title, to, linkLabel }: { id: string; title: ReactNode; to?: string; linkLabel?: ReactNode }) => (
  <div className='mb-4 flex items-end justify-between gap-4'>
    <h2 id={id} className='text-[1.375rem] font-bold tracking-[-0.02em] text-fg'>{title}</h2>
    {to && (
      <Link to={to} className='inline-flex items-center gap-1 rounded-sm text-body-sm font-semibold text-fg-secondary hover:text-fg'>
        {linkLabel}
        <Icon name='chevronRight' size={16} />
      </Link>
    )}
  </div>
);

function Home() {
  const content = useHomeContent();
  const feed = useMarketFeed({ status: 'active' });
  const open = useMemo(() => feed.cards.filter((c) => isOpen(c.market)), [feed.cards]);
  const trending = useMemo(() => [...open].sort((a, b) => b.volume - a.volume), [open]);
  const closing = useMemo(
    // The filter keeps only cards with a close date.
    () => open.filter((c) => c.closes).sort((a, b) => new Date(a.closes!).getTime() - new Date(b.closes!).getTime()).slice(0, 4).map((card) => ({ card, value: formatRelative(card.closes!) })),
    [open]
  );
  const topics = useMemo(() => {
    const counts = new Map<string, { topic: Topic; count: number }>();
    open.forEach((c) => {
      if (!c.topic.slug) return;
      const entry = counts.get(c.topic.slug) || { topic: c.topic, count: 0 };
      entry.count += 1;
      counts.set(c.topic.slug, entry);
    });
    return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 8);
  }, [open]);

  return (
    <div className='space-y-12'>
      <div className='grid gap-8 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:items-start'>
        {content.loading ? (
          <div className='h-80 animate-pulse rounded-3xl bg-surface-1' aria-hidden='true' />
        ) : content.html ? (
          // HTML comes from the admin CMS editor, which sanitises it server-side.
          <div className='cms-content min-w-0' dangerouslySetInnerHTML={{ __html: content.html }} />
        ) : (
          <section className='rounded-3xl border border-border-subtle bg-surface-1 p-6 sm:p-8'>
            <h1 className='page-title'>Forecast what happens next</h1>
            <p className='mt-2 max-w-prose text-body text-fg-secondary'>Trade on the outcomes of real-world questions with play credits. Prices show what the crowd expects.</p>
            <Link to='/markets' className='btn btn-primary btn-lg mt-6'>Browse markets</Link>
          </section>
        )}
        <aside className='space-y-5' aria-label='Live markets'>
          <RailList
            title='Most traded'
            icon='flame'
            rows={trending.slice(0, 5).map((card) => ({ card, value: card.kind === 'group' ? `${card.answerCount} answers` : pct(card.p) }))}
            empty={feed.loading ? 'Loading markets…' : 'No open markets yet.'}
          />
          <RailList title='Closing soon' icon='clock' rows={closing} empty={feed.loading ? 'Loading markets…' : 'No open markets with a close date.'} />
        </aside>
      </div>

      <section aria-labelledby='home-trending'>
        <SectionHead id='home-trending' title='Trending markets' to='/markets' linkLabel='All markets' />
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
          {feed.loading
            ? Array.from({ length: 4 }, (_, k) => <MarketCardSkeleton key={k} />)
            : trending.slice(0, 8).map((card) => <MarketCard key={card.key} card={card} />)}
        </div>
      </section>

      {topics.length > 0 && (
        <section aria-labelledby='home-topics'>
          <SectionHead id='home-topics' title='Browse by topic' />
          <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>
            {topics.map(({ topic, count }) => (
              <li key={topic.slug}>
                <Link to={`/markets/topic/${topic.slug}`} className='flex items-center gap-3 rounded-2xl border border-border-subtle bg-surface-1 p-3 transition-colors hover:border-border-strong'>
                  <TopicTile topic={topic} size={40} />
                  <span className='min-w-0'>
                    <span className='block truncate text-body-sm font-semibold text-fg'>{topic.label}</span>
                    <span className='text-caption text-fg-muted'>{count === 1 ? '1 open market' : `${count} open markets`}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default Home;
