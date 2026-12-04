import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import Icon from '../ui/Icon';
import ProbabilityChart, { SERIES } from '../charts/ProbabilityChart';
import { formatNumber, formatRelative } from '../../utils/format';
import { PointChange, TopicTile, changeOver, historyQuery, noText, pct, useHistories, yesText } from './MarketKit';
import { cardFromRow, useGroupCard } from './useMarketFeed';
import { isOpen } from './MarketCard';
import useMediaQuery from '../../hooks/useMediaQuery';
import type { ReactNode } from 'react';
import type { BinaryCard, GroupCardAnswer, MarketCard } from './useMarketFeed';
import type { MarketDetails } from '../../api/types';

export interface RailRow {
  card: MarketCard;
  value: ReactNode;
  delta?: number | null;
}

interface RailListProps {
  title: ReactNode;
  icon: string;
  rows: RailRow[];
  empty: ReactNode;
}

// Pinned entries carry market details; a pinned child of a market group features the whole group.
// Details carry no lastProbability; the read below is a fallback that stays undefined.
export const cardFromPin = ({ details }: { details?: (MarketDetails & { lastProbability?: number }) | null }) => {
  const market = details?.market;
  if (!market) return null;
  if (market.marketGroup?.id) {
    return cardFromRow({ market: { ...market, isMarketGroupAggregate: true }, totalVolume: details.totalVolume, numUsers: details.numUsers });
  }
  return cardFromRow({ market, lastProbability: details.lastProbability, totalVolume: details.totalVolume, numUsers: details.numUsers });
};

const Slide = ({ card }: { card: MarketCard }) => {
  const wide = useMediaQuery('(min-width: 1280px)');
  const { data: group, isError: groupFailed } = useGroupCard(card.kind === 'group' ? card.groupId : null, card.kind === 'group');
  // Binary cards always carry their market id.
  const histories = useHistories(card.kind === 'binary' ? [card.marketId!] : []);
  const history = card.kind === 'binary' ? histories[card.marketId!] : null;
  // Same key as useHistories, which drops failed entries; this read only adds the error state.
  const { isError: historyFailed } = useQuery(historyQuery(card.kind === 'binary' ? String(card.marketId) : '', card.kind === 'binary'));
  const answers = group?.answers || [];
  const series = card.kind === 'group'
    ? answers.slice(0, 4).map((a) => ({ label: a.label, history: a.history })).filter((s) => s.history.length > 1)
    : history ? [{ label: yesText(card.market), history }] : [];
  const open = isOpen(card.market);
  const delta = changeOver(history);
  // Pinned details carry no current price, so prefer the last point of the fetched history.
  // Only the binary branch below reads p.
  const p = history?.length ? history[history.length - 1].p : (card as BinaryCard).p;

  return (
    <div className='grid flex-1 grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'>
      <div className='flex min-w-0 flex-col'>
        {card.kind === 'group' && groupFailed && !group ? (
          <p className='rounded-md bg-surface-2 px-4 py-6 text-center text-body-sm text-fg-secondary'>The answers could not be loaded. Open the market to see them.</p>
        ) : card.kind === 'group' ? (
          <ul className='divide-y divide-border-subtle'>
            {(answers.length ? answers.slice(0, 4) : ([0, 1, 2] as Array<Partial<GroupCardAnswer>>)).map((a, k) => (
              <li key={a.marketId || k} className='flex items-center gap-3 py-3'>
                {a.marketId ? (
                  <>
                    <span className='h-2.5 w-2.5 shrink-0 rounded-full' style={{ background: SERIES[k] }} aria-hidden='true' />
                    <span className='min-w-0 flex-1 truncate text-body font-medium text-fg'>{a.label}</span>
                    <span className='shrink-0 text-[1.375rem] font-bold tabular-nums text-fg'>{pct(a.p)}</span>
                  </>
                ) : (
                  <span className='h-6 w-full animate-pulse rounded-xs bg-surface-2' aria-hidden='true' />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div>
            <p className='flex flex-wrap items-baseline gap-x-3 gap-y-1'>
              <span className='text-[3.5rem] font-bold leading-none tracking-[-0.03em] tabular-nums text-fg'>{pct(p)}</span>
              <span className='text-body font-medium text-fg-secondary'>chance</span>
              {delta !== null && <PointChange value={delta} suffix={Math.abs(delta) === 1 ? ' pt this week' : ' pts this week'} className='text-body-sm' />}
            </p>
            {open && (
              <div className='mt-6 grid grid-cols-2 gap-3'>
                <Link to={`${card.href}?side=yes`} className='inline-flex h-12 min-w-0 items-center justify-center gap-1 rounded-lg bg-yes px-3 text-[0.9375rem] font-semibold text-on-yes transition-colors hover:bg-yes-hover'>
                  <span className='truncate'>Buy {yesText(card.market)}</span>
                  <span className='shrink-0'>· {pct(p)}</span>
                  <span className='sr-only'> on {card.title}</span>
                </Link>
                <Link to={`${card.href}?side=no`} className='inline-flex h-12 min-w-0 items-center justify-center gap-1 rounded-lg bg-no px-3 text-[0.9375rem] font-semibold text-on-no transition-colors hover:bg-no-hover'>
                  <span className='truncate'>Buy {noText(card.market)}</span>
                  <span className='shrink-0'>· {pct(1 - p)}</span>
                  <span className='sr-only'> on {card.title}</span>
                </Link>
              </div>
            )}
          </div>
        )}
        <dl className='flex gap-6 pt-6 text-caption'>
          <div><dt className='text-fg-muted'>Volume</dt><dd className='mt-0.5 font-semibold tabular text-fg'>{formatNumber(card.volume, { compact: true })} credits</dd></div>
          <div><dt className='text-fg-muted'>Traders</dt><dd className='mt-0.5 font-semibold tabular text-fg'>{formatNumber(card.traders)}</dd></div>
        </dl>
      </div>
      <div className='min-w-0'>
        {series.length > 0 ? (
          <ProbabilityChart series={series} height={wide ? 300 : 200} rangeClass='justify-end' />
        ) : groupFailed ? null : historyFailed ? (
          <p className='flex items-center justify-center rounded-md bg-surface-2 px-4 text-center text-body-sm text-fg-secondary' style={{ height: wide ? 300 : 200 }}>The price history could not be loaded.</p>
        ) : (
          <div className='animate-pulse rounded-md bg-surface-2' style={{ height: wide ? 300 : 200 }} aria-hidden='true' />
        )}
      </div>
    </div>
  );
};

export const FeaturedHero = ({ cards, label = 'Featured' }: { cards: MarketCard[]; label?: string }) => {
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [cards.length]);
  if (!cards.length) return null;
  const i = index % cards.length;
  const card = cards[i];
  const prev = cards[(i - 1 + cards.length) % cards.length];
  const next = cards[(i + 1) % cards.length];
  return (
    <section aria-roledescription='carousel' aria-label={label} className='flex min-w-0 flex-col gap-5 rounded-3xl border border-border-subtle bg-surface-1 p-5 sm:p-7'>
      <div className='flex items-start gap-4'>
        <TopicTile topic={card.topic} size={52} />
        <div className='min-w-0 flex-1'>
          <p className='text-caption font-medium text-fg-muted wrap-anywhere'>
            {label} · {card.topic.label}
            {card.closes && !card.market.isResolved ? ` · closes ${formatRelative(card.closes)}` : ''}
          </p>
          <h2 className='mt-0.5 line-clamp-3'>
            <Link to={card.href} title={card.title} className='text-[1.375rem] font-bold leading-tight tracking-[-0.015em] text-fg hover:underline sm:text-[1.625rem]'>
              {card.title}
            </Link>
          </h2>
        </div>
      </div>
      <div aria-live='polite' className='flex flex-1 flex-col'>
        <Slide key={card.key} card={card} />
      </div>
      {cards.length > 1 && (
        <div className='mt-auto flex items-center justify-between gap-3 border-t border-border-subtle pt-4'>
          <button type='button' onClick={() => setIndex(i - 1 + cards.length)} className='inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-md text-body-sm font-medium text-fg-secondary hover:text-fg'>
            <Icon name='chevronLeft' size={18} />
            <span className='sr-only'>Previous featured market: </span>
            <span className='hidden max-w-[14rem] truncate sm:inline'>{prev.title}</span>
          </button>
          <div className='flex gap-1.5' aria-hidden='true'>
            {cards.map((c, k) => <span key={c.key} className={`h-1.5 rounded-full transition-all duration-base ${k === i ? 'w-5 bg-fg' : 'w-1.5 bg-border-strong'}`} />)}
          </div>
          <button type='button' onClick={() => setIndex(i + 1)} className='inline-flex min-h-10 min-w-10 items-center justify-center gap-1 rounded-md text-body-sm font-medium text-fg-secondary hover:text-fg'>
            <span className='sr-only'>Next featured market: </span>
            <span className='hidden max-w-[14rem] truncate sm:inline'>{next.title}</span>
            <Icon name='chevronRight' size={18} />
          </button>
        </div>
      )}
    </section>
  );
};

export const RailList = ({ title, icon, rows, empty }: RailListProps) => (
  <section className='rounded-3xl border border-border-subtle bg-surface-1 p-5'>
    <h2 className='mb-2 flex items-center gap-2 text-[1.0625rem] font-bold text-fg'>
      <Icon name={icon} size={18} className='text-accent-fg' />
      {title}
    </h2>
    {rows.length === 0 ? (
      <p className='py-3 text-body-sm text-fg-muted'>{empty}</p>
    ) : (
      <ol>
        {rows.map(({ card, value, delta }, k) => (
          <li key={card.key}>
            <Link to={card.href} className='-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-surface-2'>
              <span className='w-4 text-caption font-semibold tabular-nums text-fg-muted'>{k + 1}</span>
              <TopicTile topic={card.topic} size={32} />
              <span className='line-clamp-2 min-w-0 flex-1 text-body-sm font-medium leading-snug text-fg'>{card.title}</span>
              <span className='flex flex-col items-end'>
                <span className='text-[0.9375rem] font-bold tabular-nums text-fg'>{value}</span>
                {delta !== undefined && <PointChange value={delta} />}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    )}
  </section>
);

// Movers need each market's history; only the most-traded open binaries are checked.
export const useMovers = (cards: MarketCard[], limit = 4) => {
  const candidates = useMemo(
    () => cards.filter((c): c is BinaryCard => c.kind === 'binary' && isOpen(c.market)).sort((a, b) => b.volume - a.volume).slice(0, 8),
    [cards],
  );
  // Binary cards always carry their market id; the filter drops null deltas.
  const histories = useHistories(candidates.map((c) => c.marketId!));
  return useMemo(
    () => candidates
      .map((card) => ({ card, value: pct(card.p), delta: changeOver(histories[card.marketId!]) }))
      .filter((r) => r.delta !== null && r.delta !== 0)
      .sort((a, b) => Math.abs(b.delta!) - Math.abs(a.delta!))
      .slice(0, limit),
    [candidates, histories, limit],
  );
};
