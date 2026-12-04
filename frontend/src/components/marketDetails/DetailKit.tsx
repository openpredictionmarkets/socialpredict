import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon';
import { toast } from '../ui/Toast';
import { Avatar, CHIP_CLASS } from '../ui/Market';
import type { statusFor } from '../ui/Market';
import StewardTag from '../markets/StewardTag';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';
import { formatDate, formatDateTime, formatNumber, formatRelative } from '../../utils/format';
import { TopicTile, pct } from '../markets/MarketKit';
import { cardFromRow } from '../markets/useMarketFeed';
import type { ReactNode } from 'react';
import type { BinaryCard } from '../markets/useMarketFeed';
import type { Topic } from '../markets/topics';
import type { MarketDiscoveryReadModel } from '../../api/types';

type Status = ReturnType<typeof statusFor>;

interface DetailHeaderProps {
  topic: Topic;
  title: string;
  status?: Status | null;
  tags?: Array<{ slug?: string; displayName?: string }>;
  volume?: number;
  traders?: number;
  closes?: string | null;
  isOpen?: boolean;
  isResolved?: boolean;
  creator?: string;
  creatorEmoji?: string | null;
  steward?: string | null;
}

export const PANEL = 'rounded-3xl border border-border-subtle bg-surface-1';

// `?side=yes|no` and `?answer=<marketId>` come from the trade shortcuts on market cards.
export const useTradeIntent = () => {
  const { search } = useLocation();
  return useMemo((): { side: 'YES' | 'NO' | null; answer: number | null } => {
    const params = new URLSearchParams(search);
    const side = String(params.get('side') || '').toUpperCase();
    const answer = Number(params.get('answer')) || null;
    return { side: side === 'YES' || side === 'NO' ? side : null, answer };
  }, [search]);
};

const ShareButton = ({ title }: { title: string }) => {
  const share = async () => {
    const url = window.location.href.split('?')[0];
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast('Link copied');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') toast('Could not copy the link', { tone: 'error' });
    }
  };
  return (
    <button type='button' onClick={share} className='inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-fg-secondary hover:bg-surface-2 hover:text-fg'>
      <Icon name='share' size={18} />
      <span className='sr-only'>Share market</span>
    </button>
  );
};

export const DetailHeader = ({ topic, title, status, tags = [], volume, traders, closes, isOpen, isResolved, creator, creatorEmoji, steward }: DetailHeaderProps) => (
  <header>
    <nav aria-label='Breadcrumb' className='mb-4'>
      <ol className='flex items-center gap-1.5 text-body-sm text-fg-muted'>
        <li><Link to='/markets' className='rounded-sm hover:text-fg'>Markets</Link></li>
        {topic.slug && (
          <>
            <li aria-hidden='true'><Icon name='chevronRight' size={14} /></li>
            <li><Link to={`/markets/topic/${topic.slug}`} className='rounded-sm hover:text-fg'>{topic.label}</Link></li>
          </>
        )}
      </ol>
    </nav>
    <div className='flex items-start gap-4'>
      <span className='hidden sm:block'><TopicTile topic={topic} size={64} /></span>
      <span className='sm:hidden'><TopicTile topic={topic} size={48} /></span>
      <div className='min-w-0 flex-1'>
        {(status || tags.length > 0) && (
          <div className='mb-2 flex flex-wrap items-center gap-1.5'>
            {status && <span className={CHIP_CLASS[status.tone] || CHIP_CLASS.neutral}><span className='truncate'>{status.label}</span></span>}
            {tags.filter((t) => t.slug && t.slug !== topic.slug).slice(0, 3).map((t) => (
              <Link key={t.slug} to={`/markets/topic/${t.slug}`} className='rounded-full bg-surface-2 px-2.5 py-0.5 text-caption font-medium text-fg-secondary hover:text-fg'>
                {t.displayName || t.slug}
              </Link>
            ))}
          </div>
        )}
        <h1 className='text-[1.5rem] font-bold leading-tight tracking-[-0.02em] text-fg wrap-anywhere sm:text-[1.875rem]'>{title}</h1>
        <p className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-fg-muted'>
          <span className='inline-flex items-center gap-1.5'><Icon name='coin' size={15} /> <span className='tabular'>{formatNumber(Math.round(volume || 0), { compact: true })}</span> vol</span>
          <span className='inline-flex items-center gap-1.5'><Icon name='users' size={15} /> <span className='tabular'>{formatNumber(traders || 0)}</span> {traders === 1 ? 'trader' : 'traders'}</span>
          {closes && (
            <span className='inline-flex items-center gap-1.5' title={formatDateTime(closes)}>
              <Icon name='clock' size={15} />
              {isResolved ? `Resolved · closed ${formatDate(closes)}` : isOpen ? `Closes ${formatRelative(closes)}` : `Closed ${formatDate(closes)}`}
            </span>
          )}
        </p>
        <div className='mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-body-sm text-fg-muted'>
          <Link to={`/user/${creator}`} className='inline-flex min-h-6 items-center gap-2 rounded-sm hover:text-fg'>
            <Avatar emoji={creatorEmoji} name={creator} size={22} />
            <span>@{creator}</span>
          </Link>
          <StewardTag username={steward} creatorUsername={creator} />
        </div>
      </div>
      <ShareButton title={title} />
    </div>
  </header>
);

export const TicketCard = ({ topic, title, subtitle, children, className = '' }: { topic: Topic; title: ReactNode; subtitle: ReactNode; children?: ReactNode; className?: string }) => (
  <section aria-label='Trade' className={`${PANEL} p-5 ${className}`}>
    <div className='mb-4 flex items-center gap-3'>
      <TopicTile topic={topic} size={40} />
      <div className='min-w-0'>
        <p className='truncate text-caption text-fg-muted'>{title}</p>
        <p className='truncate text-[0.9375rem] font-semibold text-fg'>{subtitle}</p>
      </div>
    </div>
    {children}
  </section>
);

export const ClosedTicket = ({ status, children }: { status?: Status | null; children?: ReactNode }) => (
  <div className='space-y-2 py-2 text-center'>
    {status && <span className={CHIP_CLASS[status.tone] || CHIP_CLASS.neutral}><span className='truncate'>{status.label}</span></span>}
    <p className='text-body-sm text-fg-secondary'>{children}</p>
  </div>
);

// Up to four other open markets that share the topic tag.
// Keyed on the topic only, so markets in the same topic share one request.
export const useRelated = (tagSlug: string, excludeKey: string | undefined) => {
  const { data: cards } = useQuery({
    queryKey: queryKeys.related(tagSlug),
    queryFn: ({ signal }) =>
      getJson<MarketDiscoveryReadModel>(`/v0/read/market-discovery/markets?status=active&limit=12&tagSlug=${encodeURIComponent(tagSlug)}`, { signal })
        .then((body) => (body?.markets || []).filter((r) => r?.market && !r.market.isMarketGroupAggregate).map(cardFromRow) as BinaryCard[]), // group aggregates are filtered out
    enabled: Boolean(tagSlug),
  });
  return useMemo(() => (tagSlug && cards ? cards.filter((c) => c.key !== excludeKey).slice(0, 4) : []), [tagSlug, cards, excludeKey]);
};

export const RelatedMarkets = ({ topic, cards }: { topic: Topic; cards: BinaryCard[] }) => {
  if (!cards.length) return null;
  return (
    <section className={`${PANEL} p-5`}>
      <h2 className='mb-2 text-[1rem] font-bold text-fg'>More in {topic.label}</h2>
      <ul>
        {cards.map((c) => (
          <li key={c.key}>
            <Link to={c.href} className='-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-surface-2'>
              <TopicTile topic={c.topic} size={32} />
              <span className='line-clamp-2 min-w-0 flex-1 text-body-sm font-medium leading-snug text-fg'>{c.title}</span>
              <span className='text-[0.9375rem] font-bold tabular-nums text-fg'>{pct(c.p)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

// Fixed above the phone tab bar; on tablets it sits at the bottom edge. Hidden once the ticket is in the rail.
export const TradeBarShell = ({ children }: { children?: ReactNode }) => (
  <div data-trade-zone className='fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-sticky border-t border-border-subtle bg-canvas/95 px-4 py-3 backdrop-blur md:bottom-0 md:pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden'>
    <div className='mx-auto max-w-xl'>{children}</div>
  </div>
);
