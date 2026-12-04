import React from 'react';
import { Link } from 'react-router-dom';
import { CHIP_CLASS, statusFor } from '../ui/Market';
import { formatNumber, formatRelative } from '../../utils/format';
import { summarizeGroupedResolutions } from '../../helpers/marketGroups';
import { ChanceGauge, Sparkline, TopicTile, changeOver, noText, pct, useHistories, useInView, yesText } from './MarketKit';
import { useGroupCard } from './useMarketFeed';
import type { ReactNode } from 'react';
import type { StatusMarket } from '../ui/Market';
import type { ChartPoint } from '../charts/ProbabilityChart';
import type { BinaryCard as BinaryCardData, GroupCard as GroupCardData, GroupCardAnswer, MarketCard as FeedCard } from './useMarketFeed';

interface TradeButtonProps {
  to: string;
  tone: 'yes' | 'no';
  children?: ReactNode;
  context?: string;
  compact?: boolean;
}

const CARD = 'min-w-0 group/card relative flex min-h-[13rem] flex-col rounded-2xl border border-border-subtle bg-surface-1 p-4 transition-[border-color,box-shadow] duration-fast hover:border-border-strong hover:shadow-[0_8px_28px_-14px_rgb(0_0_0/0.45)]';

export const isOpen = (market: StatusMarket | null | undefined) => statusFor(market).tone === 'open' || statusFor(market).tone === 'warning';

const closesText = (card: FeedCard) => {
  const st = statusFor(card.market);
  if (card.market?.isResolved) return 'Resolved';
  if (st.label === 'Closed') return 'Closed';
  return card.closes ? `Closes ${formatRelative(card.closes)}` : '';
};

const Foot = ({ card, extra }: { card: FeedCard; extra?: ReactNode }) => (
  <div className='mt-auto flex items-center gap-2 pt-3 text-caption text-fg-muted'>
    <span className='tabular'>{formatNumber(card.volume, { compact: true })} vol</span>
    <span aria-hidden='true'>·</span>
    <span className='truncate'>{closesText(card)}</span>
    {extra && <span className='ml-auto shrink-0'>{extra}</span>}
  </div>
);

const Title = ({ card }: { card: FeedCard }) => (
  <Link to={card.href} className='flex min-w-0 flex-1 items-start gap-3 rounded-sm after:absolute after:inset-0 after:rounded-2xl'>
    <TopicTile topic={card.topic} size={40} />
    <h3 className='line-clamp-2 text-[0.9375rem] font-semibold leading-[1.35] text-fg wrap-anywhere group-hover/card:underline group-hover/card:decoration-border-strong group-hover/card:underline-offset-2'>
      {card.title}
    </h3>
  </Link>
);

// Trade shortcuts sit above the card-wide link so they stay separately clickable.
// `context` stays outside the truncating span: an absolutely positioned sr-only child would escape its clip.
const TradeButton = ({ to, tone, children, context, compact = false }: TradeButtonProps) => (
  <Link
    to={to}
    className={`relative z-[1] inline-flex min-w-0 items-center justify-center whitespace-nowrap rounded-md font-semibold transition-colors duration-fast ${
      compact ? 'h-7 min-w-[2.75rem] px-2.5 text-caption' : 'h-10 px-2 text-body-sm'
    } ${tone === 'yes' ? 'bg-yes/15 text-yes hover:bg-yes hover:text-on-yes' : 'bg-no/15 text-no hover:bg-no hover:text-on-no'}`}
  >
    <span className='min-w-0 truncate'>{children}</span>
    {context && <span className='sr-only'> on {context}</span>}
  </Link>
);

const BinaryCard = ({ card, history }: { card: BinaryCardData; history?: ChartPoint[] }) => {
  const { market } = card;
  const open = isOpen(market);
  const st = statusFor(market);
  const yes = yesText(market);
  const no = noText(market);
  return (
    <article className={CARD}>
      <div className='flex items-start gap-3'>
        <Title card={card} />
        {!market.isResolved && <ChanceGauge p={card.p} />}
      </div>
      {market.isResolved ? (
        <div className='mt-4 flex flex-1 flex-col justify-center'>
          <span className={`${CHIP_CLASS[st.tone] || CHIP_CLASS.neutral} self-start px-2.5 py-1 text-body-sm`}>{st.label}</span>
          <p className='mt-2 text-caption text-fg-muted'>Last traded at {pct(card.p)}</p>
        </div>
      ) : (
        <>
          <div className='mt-2 h-10'>{history && <Sparkline history={history} height={40} color={card.p >= 0.5 ? 'rgb(var(--yes))' : 'rgb(var(--no))'} />}</div>
          {open ? (
            <div className='mt-2 grid grid-cols-2 gap-2'>
              <TradeButton to={`${card.href}?side=yes`} tone='yes' context={card.title}>Buy {yes}</TradeButton>
              <TradeButton to={`${card.href}?side=no`} tone='no' context={card.title}>Buy {no}</TradeButton>
            </div>
          ) : (
            <p className='mt-2 rounded-md bg-surface-2 px-3 py-2.5 text-center text-caption font-medium text-fg-secondary'>Trading closed · awaiting resolution</p>
          )}
        </>
      )}
      <Foot card={card} extra={<span className='tabular'>{formatNumber(card.traders)} traders</span>} />
    </article>
  );
};

const GroupCard = ({ card, visible }: { card: GroupCardData; visible: boolean }) => {
  const { data: group, isError } = useGroupCard(card.groupId, visible);
  const open = isOpen(card.market);
  const resolution = summarizeGroupedResolutions(card.resolvedChildren);
  const answers = group?.answers || [];
  const rest = Math.max(0, (answers.length || card.answerCount) - 3);
  return (
    <article className={CARD}>
      <div className='flex items-start gap-3'>
        <Title card={card} />
      </div>
      {resolution ? (
        <p className={`mt-4 text-body-sm font-semibold ${resolution.className}`}>{resolution.label}</p>
      ) : isError && !group ? (
        <p className='mt-3 rounded-md bg-surface-2 px-3 py-2.5 text-center text-caption font-medium text-fg-secondary'>
          {card.answerCount ? `${card.answerCount} answers · ` : ''}open the market to see the chances
        </p>
      ) : (
        <ul className='mt-3 space-y-1.5'>
          {// Until the answers load, three numbers stand in; their missing marketId renders skeleton rows.
          (answers.length ? answers.slice(0, 3) : ([0, 1, 2] as Array<Partial<GroupCardAnswer>>)).map((a, i) => (
            <li key={a.marketId || i} className='flex h-7 items-center gap-2'>
              {a.marketId ? (
                <>
                  <span className='min-w-0 flex-1 truncate text-body-sm text-fg-secondary'>{a.label}</span>
                  <span className='w-10 text-right text-[0.9375rem] font-bold tabular-nums text-fg'>{pct(a.p)}</span>
                  {open && (
                    <>
                      <TradeButton compact tone='yes' to={`${card.href}?answer=${a.marketId}&side=yes`} context={a.label}>Yes</TradeButton>
                      <TradeButton compact tone='no' to={`${card.href}?answer=${a.marketId}&side=no`} context={a.label}>No</TradeButton>
                    </>
                  )}
                </>
              ) : (
                <span className='h-4 w-full animate-pulse rounded-xs bg-surface-2' aria-hidden='true' />
              )}
            </li>
          ))}
        </ul>
      )}
      <Foot card={card} extra={rest > 0 ? <span className='font-medium text-fg-secondary'>+{rest} more</span> : null} />
    </article>
  );
};

// A card fetches its own sparkline or answers once it scrolls near the viewport.
const MarketCard = ({ card }: { card: FeedCard }) => {
  const [ref, visible] = useInView();
  // Binary cards always carry their market's id.
  const histories = useHistories(card.kind === 'binary' && !card.market.isResolved ? [card.marketId!] : [], visible);
  return (
    <div ref={ref} className='flex min-w-0 [&>article]:flex-1'>
      {card.kind === 'group' ? <GroupCard card={card} visible={visible} /> : <BinaryCard card={card} history={histories[card.marketId!]} />}
    </div>
  );
};

export const MarketCardSkeleton = () => (
  <div className='flex min-h-[13rem] flex-col rounded-2xl border border-border-subtle bg-surface-1 p-4' aria-hidden='true'>
    <div className='flex gap-3'>
      <span className='h-10 w-10 animate-pulse rounded-md bg-surface-2' />
      <span className='flex-1 space-y-2'>
        <span className='block h-4 animate-pulse rounded-xs bg-surface-2' />
        <span className='block h-4 w-2/3 animate-pulse rounded-xs bg-surface-2' />
      </span>
    </div>
    <span className='mt-auto block h-10 animate-pulse rounded-md bg-surface-2' />
  </div>
);

export { changeOver };
export default MarketCard;
