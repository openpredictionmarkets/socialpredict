import React from 'react';
import { Link } from 'react-router-dom';
import MarketTagChips from './MarketTagChips';
import { stewardUsernameFor } from './StewardTag';
import { Avatar, CHIP_CLASS, Probability, SplitBar, statusFor } from '../ui/Market';
import Icon from '../ui/Icon';
import { formatNumber, formatRelative, formatDate } from '../../utils/format';
import {
  groupMarketRows,
  groupedMarketBadgeLabel,
  groupedMarketResolutionSummary,
  isGroupedMarketAggregate,
  marketDisplayRoute,
} from '../../helpers/marketGroups';
import type { ReactNode } from 'react';
import type { LooseMarket, MarketRow as MarketRowData } from '../../helpers/marketGroups';
import type { Creator } from '../../api/types';

type Status = ReturnType<typeof statusFor>;

export const creatorEmoji = (creator: { personalEmoji?: string } | null | undefined) => {
  const emoji = creator?.personalEmoji;
  return emoji && emoji !== 'NONE' ? emoji : null;
};

const closesLabel = (market: LooseMarket, status: Status) => {
  if (market.isResolved) return null;
  if (!market.resolutionDateTime) return null;
  if (status.label === 'Closed') return `Closed ${formatDate(market.resolutionDateTime)}`;
  return `Closes ${formatRelative(market.resolutionDateTime)}`;
};

const ResultBlock = ({ marketData, market, status }: { marketData: MarketRowData; market: LooseMarket; status: Status }) => {
  if (isGroupedMarketAggregate(marketData)) {
    const summary = groupedMarketResolutionSummary(marketData);
    return (
      <div className='text-right'>
        <span className='text-num-lg font-bold text-fg'>{groupedMarketBadgeLabel(marketData)}</span>
        {summary?.label && <p className='text-micro text-fg-muted'>{summary.label}</p>}
      </div>
    );
  }
  const p = Number(marketData.lastProbability);
  if (market.isResolved) {
    return (
      <div className='flex flex-col items-end gap-1'>
        <span className={CHIP_CLASS[status.tone] || CHIP_CLASS.neutral}>{status.label}</span>
        {Number.isFinite(p) && <span className='text-micro text-fg-muted tabular'>Last {Math.round(p * 100)}%</span>}
      </div>
    );
  }
  return (
    <div className='flex w-14 flex-col items-end gap-1.5 min-[400px]:w-[4.75rem] sm:w-24'>
      <div className='flex items-baseline gap-1'>
        <Probability value={p} open />
        <span className='hidden text-micro text-fg-muted min-[400px]:inline'>chance</span>
      </div>
      <SplitBar probability={p} />
    </div>
  );
};

export const MarketRow = ({ marketData }: { marketData: MarketRowData }) => {
  const market: LooseMarket = marketData?.market ?? {};
  const creator: Partial<Creator> = marketData?.creator ?? {};
  const route = marketDisplayRoute(marketData);
  const status = statusFor(market);
  const creatorName = creator.username ?? market.creatorUsername ?? 'unknown';
  const steward = stewardUsernameFor(market, creatorName);
  const closes = closesLabel(market, status);
  const isGroup = isGroupedMarketAggregate(marketData);
  const traders = Number(marketData.numUsers) || 0;
  const meta = [
    <Link key='c' to={`/user/${creatorName}`} className='relative z-10 rounded-sm hover:text-fg hover:underline'>
      @{creatorName}
    </Link>,
    steward && steward !== creatorName && steward !== 'unknown' && (
      <Link key='s' to={`/user/${steward}`} className='relative z-10 rounded-sm hover:text-fg hover:underline'>
        Steward @{steward}
      </Link>
    ),
    closes,
    <>
      <span className='tabular'>{formatNumber(traders)}</span> {traders === 1 ? 'trader' : 'traders'}
    </>,
    <>
      <span className='tabular'>{formatNumber(marketData.totalVolume, { compact: true })}</span> vol
    </>,
  ].filter(Boolean);

  return (
    <li className='group relative flex items-center has-[h3_a:focus-visible]:z-10 has-[h3_a:focus-visible]:outline has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:-outline-offset-2 has-[h3_a:focus-visible]:outline-accent-fg gap-3 border-b border-border-subtle px-4 py-3.5 transition-colors duration-fast last:border-b-0 hover:bg-surface-2 sm:gap-4 sm:px-5'>
      <Avatar emoji={creatorEmoji(creator)} name={creatorName} size={32} className='hidden self-start sm:inline-flex' />
      <div className='min-w-0 flex-1'>
        <h3 className='text-title-sm font-semibold text-fg wrap-anywhere'>
          <Link
            to={route}
            className='line-clamp-2 rounded-sm after:absolute after:inset-0 after:content-[""] focus-visible:!outline-none'
          >
            {market.questionTitle || 'Untitled market'}
          </Link>
        </h3>
        <div className='mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-fg-muted'>
          {status.tone === 'warning' && <span className='chip chip-warning'>Closing soon</span>}
          {status.label === 'Closed' && <span className='chip chip-neutral'>Closed</span>}
          {isGroup && <span className='chip chip-info'>Grouped</span>}
          <ul className='contents'>
            {meta.map((item, i) => (
              <li key={i} className={`whitespace-nowrap ${i < meta.length - 1 ? "after:ml-2 after:text-border-strong after:content-['·']" : ''}`}>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <MarketTagChips tags={market.tags || []} className='relative z-10 mt-2' />
      </div>
      <ResultBlock marketData={marketData} market={market} status={status} />
      <Icon name='chevronRight' size={18} className='hidden text-fg-muted transition-transform duration-fast group-hover:translate-x-0.5 md:block' />
    </li>
  );
};

export const MarketListSkeleton = ({ rows = 6 }: { rows?: number }) => (
  <ul className='panel overflow-hidden' aria-hidden='true'>
    {Array.from({ length: rows }).map((_, i) => (
      <li key={i} className='flex items-center gap-4 border-b border-border-subtle px-5 py-4 last:border-b-0'>
        <span className='hidden h-8 w-8 rounded-full bg-surface-3 sm:block' />
        <span className='flex-1 space-y-2'>
          <span className='block h-4 w-3/4 rounded-sm bg-surface-3' />
          <span className='block h-3 w-1/2 rounded-sm bg-surface-2' />
        </span>
        <span className='h-6 w-14 rounded-sm bg-surface-3' />
      </li>
    ))}
  </ul>
);

export const EmptyState = ({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) => (
  <div className='panel flex flex-col items-center px-6 py-12 text-center'>
    <p className='text-title-sm font-semibold text-fg'>{title}</p>
    {children && <p className='mt-1 max-w-sm text-body-sm text-fg-muted'>{children}</p>}
    {action && <div className='mt-5'>{action}</div>}
  </div>
);

interface MarketListProps {
  markets?: MarketRowData[] | null;
  grouped?: boolean;
  label?: string;
  emptyTitle?: ReactNode;
  emptyText?: ReactNode;
}

const MarketList = ({ markets, grouped = false, label = 'Markets', emptyTitle = 'No markets found', emptyText }: MarketListProps) => {
  const rows = grouped ? markets || [] : groupMarketRows(markets || []);
  if (rows.length === 0) return <EmptyState title={emptyTitle}>{emptyText}</EmptyState>;
  return (
    <ul className='panel overflow-hidden' aria-label={label}>
      {rows.map((marketData, index) => (
        <MarketRow
          key={marketData.market?.marketGroup?.id ? `g${marketData.market.marketGroup.id}` : `m${marketData.market?.id ?? index}`}
          marketData={marketData}
        />
      ))}
    </ul>
  );
};

export default MarketList;
