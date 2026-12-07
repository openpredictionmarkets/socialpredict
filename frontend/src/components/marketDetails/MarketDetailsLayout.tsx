import React, { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { invalidateAfterResolve } from '../../api/queryKeys';
import ResolutionAlert from '../resolutions/ResolutionAlert';
import ProbabilityChart from '../charts/ProbabilityChart';
import ActivityTabs from '../tabs/ActivityTabs';
import TradeTabs from '../tabs/TradeTabs';
import ResolveModalButton from '../modals/resolution/ResolveModal';
import { stewardUsernameFor } from '../markets/StewardTag';
import { creatorEmoji } from '../markets/MarketList';
import GroupedMarketDetailsLayout from './GroupedMarketDetailsLayout';
import MarketAbout from './MarketAbout';
import { MarketTradeBar, TradeSheet } from './MarketTradeBar';
import { ClosedTicket, DetailHeader, PANEL, RelatedMarkets, TicketCard, useRelated, useTradeIntent } from './DetailKit';
import { CoinAmount, statusFor } from '../ui/Market';
import { PointChange, changeOver, historyFromDetails, pct } from '../markets/MarketKit';
import { topicForMarket } from '../markets/topics';
import { useMarketLabels } from '../../hooks/useMarketLabels';
import useMediaQuery from '../../hooks/useMediaQuery';
import { formatDate, formatProbability } from '../../utils/format';
import type { ReactNode } from 'react';
import type { NormalizedCreator, NormalizedDescriptionAmendment, NormalizedFreshness, NormalizedMarket, NormalizedMarketDetails } from '../../hooks/useMarketDetails';

type Side = 'YES' | 'NO';

interface MarketDetailsTableProps {
  // The details endpoint sends neither lifecycleStatus nor status, so the amend check's status list always sees ''.
  market: NormalizedMarket & { lifecycleStatus?: string };
  creator: NormalizedCreator;
  numUsers: number;
  totalVolume: number;
  marketDust: number;
  currentProbability: number;
  probabilityChanges: NormalizedMarketDetails['probabilityChanges'];
  freshness: NormalizedFreshness | null;
  descriptionAmendments?: NormalizedDescriptionAmendment[];
  marketId: number | null;
  username: string | null | undefined;
  usertype?: string | null;
  moderatorStatus?: string | null;
  isLoggedIn: boolean;
  token: string | null | undefined;
}

const Fact = ({ label, children }: { label: ReactNode; children?: ReactNode }) => (
  <div className='min-w-0'>
    <dt className='text-caption text-fg-muted'>{label}</dt>
    <dd className='mt-0.5 truncate text-body-sm font-semibold text-fg'>{children}</dd>
  </div>
);

function MarketDetailsTable({
  market,
  creator,
  numUsers,
  totalVolume,
  marketDust,
  currentProbability,
  probabilityChanges,
  freshness,
  descriptionAmendments = [],
  marketId: marketIdProp,
  username,
  usertype,
  moderatorStatus,
  isLoggedIn,
  token,
}: MarketDetailsTableProps) {
  const safeMarket = market ?? {};
  const safeCreator = creator ?? {};
  // The page renders this only once the market has loaded, with its id.
  const marketId = (marketIdProp ?? safeMarket.id)!;
  const creatorUsername = safeMarket.creatorUsername ?? safeCreator.username ?? 'unknown';
  const stewardUsername = stewardUsernameFor(safeMarket, creatorUsername);
  const { yesLabel, noLabel } = useMarketLabels(safeMarket);
  const status = statusFor(safeMarket);
  const queryClient = useQueryClient();
  const [sheetOutcome, setSheetOutcome] = useState<Side | undefined>(undefined);
  const wide = useMediaQuery('(min-width: 1024px)');
  const intent = useTradeIntent();
  const topic = useMemo(() => topicForMarket(safeMarket), [safeMarket]);
  const history = useMemo(
    () => historyFromDetails({ probabilityChanges, market: safeMarket }),
    [probabilityChanges, safeMarket]
  );
  const delta = useMemo(() => changeOver(history), [history]);
  const related = useRelated(safeMarket.marketGroup?.id ? '' : topic.slug, `m${safeMarket.id}`);

  // A card's Buy shortcut lands here with ?side; phones open the trade sheet straight away.
  useEffect(() => {
    if (intent.side && token && !wide) setSheetOutcome(intent.side);
  }, [intent.side, token, wide]);

  if (safeMarket.marketGroup?.id) {
    return (
      <GroupedMarketDetailsLayout
        marketGroup={safeMarket.marketGroup}
        fallbackMarket={safeMarket}
        creator={safeCreator}
        isLoggedIn={isLoggedIn}
        token={token}
        username={username}
        usertype={usertype}
        moderatorStatus={moderatorStatus}
      />
    );
  }

  const handleResolved = () => {
    invalidateAfterResolve(queryClient, { marketId });
  };
  // The trade form invalidates the market, balances and lists itself.
  const handleTransactionSuccess = () => {
    setSheetOutcome(undefined);
  };

  // isOpen and canAmend may be '' or null, which every reader treats as false.
  const isOpen = (!safeMarket.isResolved && safeMarket.resolutionDateTime && new Date(safeMarket.resolutionDateTime) > new Date()) as boolean;
  const isSteward = Boolean(username) && String(username).trim() === String(stewardUsername || '').trim();
  const canResolve = !safeMarket.isResolved && isSteward && Boolean(token);
  const canAmend = (
    isLoggedIn &&
    token &&
    !safeMarket.isResolved &&
    ['proposed', 'published', 'active', ''].includes(String(safeMarket.lifecycleStatus || safeMarket.status || '').toLowerCase()) &&
    isSteward) as boolean;
  const freshnessAt = freshness?.generatedAt ? new Date(freshness.generatedAt) : null;
  const tradeProps = { marketId, market: safeMarket, token, onTransactionSuccess: handleTransactionSuccess, currentProbability };

  return (
    <>
      <div className='grid gap-8 lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:items-start'>
        <article className='min-w-0 space-y-6'>
          <DetailHeader
            topic={topic}
            title={safeMarket.questionTitle}
            status={status.tone !== 'open' ? status : null}
            tags={safeMarket.tags || []}
            volume={totalVolume}
            traders={numUsers}
            closes={safeMarket.resolutionDateTime}
            isOpen={isOpen}
            isResolved={safeMarket.isResolved}
            creator={creatorUsername}
            creatorEmoji={creatorEmoji(safeCreator)}
            steward={stewardUsername}
          />

          <ResolutionAlert isResolved={safeMarket.isResolved} resolutionResult={safeMarket.resolutionResult} market={safeMarket} />

          <section aria-labelledby='chance-heading' className={`${PANEL} p-5 sm:p-6`}>
            <h2 id='chance-heading' className='sr-only'>Chance over time</h2>
            <p className='mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1'>
              <span className='text-[2.75rem] font-bold leading-none tracking-[-0.03em] tabular-nums text-fg'>
                {formatProbability(currentProbability, { open: isOpen })}
              </span>
              <span className='text-body font-medium text-fg-secondary'>
                chance of <span className='font-semibold text-yes'>{yesLabel}</span>
              </span>
              {delta !== null && delta !== 0 && <PointChange value={delta} suffix={Math.abs(delta) === 1 ? ' pt this week' : ' pts this week'} className='text-body-sm' />}
            </p>
            {history.length > 1 ? (
              <ProbabilityChart series={[{ label: yesLabel, history }]} height={wide ? 300 : 200} label={`Chance of ${yesLabel} over time`} />
            ) : (
              <p className='rounded-xl bg-surface-2 px-4 py-10 text-center text-body-sm text-fg-muted'>The chart appears after the first trade.</p>
            )}
          </section>

          {canResolve && (
            <div className={`${PANEL} flex flex-wrap items-center justify-between gap-3 px-5 py-4`}>
              <p className='text-body-sm text-fg-secondary'>You’re the steward of this market.</p>
              <ResolveModalButton marketId={marketId} token={token} market={safeMarket} onResolved={handleResolved} />
            </div>
          )}

          <section className={`${PANEL} space-y-6 p-5 sm:p-6`}>
            <MarketAbout description={safeMarket.description ?? ''} amendments={descriptionAmendments} canAmend={canAmend} token={token} marketId={marketId} />
            <dl className='grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border-subtle pt-5 sm:grid-cols-4'>
              <Fact label='Created'>{safeMarket.createdAt ? formatDate(safeMarket.createdAt) : '—'}</Fact>
              <Fact label={safeMarket.isResolved ? 'Closed' : 'Closes'}>{safeMarket.resolutionDateTime ? formatDate(safeMarket.resolutionDateTime) : '—'}</Fact>
              <Fact label='Volume'><CoinAmount value={Math.round(totalVolume || 0)} compact /></Fact>
              {marketDust > 0 ? <Fact label='Dust'><CoinAmount value={marketDust} /></Fact> : <Fact label='Last price'>{pct(currentProbability)}</Fact>}
            </dl>
          </section>

          <section aria-label='Activity'>
            <ActivityTabs key={marketId} marketId={marketId} market={safeMarket} />
          </section>

          {freshnessAt && !Number.isNaN(freshnessAt.getTime()) && (
            <p className='text-caption text-fg-muted'>
              Figures on this page were generated at {freshnessAt.toLocaleTimeString()}. Trade confirmations are authoritative.
            </p>
          )}
        </article>

        <aside aria-label='Trade and related markets' className='hidden space-y-5 lg:sticky lg:top-[5.75rem] lg:block'>
          <TicketCard topic={topic} title={safeMarket.questionTitle} subtitle={isOpen ? `${yesLabel} / ${noLabel}` : status.label}>
            {isOpen ? (
              <TradeTabs key={intent.side || 'none'} initialOutcome={intent.side} {...tradeProps} />
            ) : (
              <ClosedTicket status={status}>
                {safeMarket.isResolved
                  ? 'This market has been resolved. Trading is closed.'
                  : `Trading closed ${safeMarket.resolutionDateTime ? formatDate(safeMarket.resolutionDateTime) : ''}. The steward will resolve it soon.`}
              </ClosedTicket>
            )}
          </TicketCard>
          <RelatedMarkets topic={topic} cards={related} />
        </aside>
      </div>

      {isOpen && (
        <>
          <div className='h-20 lg:hidden' aria-hidden='true' />
          <MarketTradeBar isLoggedIn={Boolean(token)} yesLabel={yesLabel} noLabel={noLabel} probability={currentProbability} onPick={setSheetOutcome} />
          <TradeSheet open={sheetOutcome !== undefined} outcome={sheetOutcome} onClose={() => setSheetOutcome(undefined)} title={safeMarket.questionTitle} {...tradeProps} />
        </>
      )}
    </>
  );
}

export default MarketDetailsTable;
