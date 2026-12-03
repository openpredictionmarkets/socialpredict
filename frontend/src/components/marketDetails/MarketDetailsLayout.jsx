import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ResolutionAlert from '../resolutions/ResolutionAlert';
import MarketChart from '../charts/MarketChart';
import ActivityTabs from '../tabs/ActivityTabs';
import TradeTabs from '../tabs/TradeTabs';
import ResolveModalButton from '../modals/resolution/ResolveModal';
import StewardTag, { stewardUsernameFor } from '../markets/StewardTag';
import MarketTagChips from '../markets/MarketTagChips';
import { creatorEmoji } from '../markets/MarketList';
import GroupedMarketDetailsLayout from './GroupedMarketDetailsLayout';
import MarketAbout from './MarketAbout';
import { MarketTradeBar, TradeSheet } from './MarketTradeBar';
import { Avatar, CHIP_CLASS, CoinAmount, Delta, statusFor } from '../ui/Market';
import Icon from '../ui/Icon';
import { useMarketLabels } from '../../hooks/useMarketLabels';
import { formatDate, formatDateTime, formatNumber, formatProbability, formatRelative, probabilityPoints } from '../../utils/format';

const DAY = 24 * 60 * 60 * 1000;

// Change over the last 24h; null when there is no point old enough to compare against.
const dayChange = (changes = [], current) => {
  const cutoff = Date.now() - DAY;
  const older = changes.filter((c) => new Date(c.timestamp).getTime() <= cutoff);
  if (!older.length) return null;
  return probabilityPoints(older[older.length - 1].probability, current);
};

const Stat = ({ label, children }) => (
  <div className='min-w-0'>
    <dt className='text-caption text-fg-muted'>{label}</dt>
    <dd className='mt-0.5 truncate text-body font-semibold text-fg'>{children}</dd>
  </div>
);

const TradeClosedCard = ({ market, status }) => (
  <div className='space-y-2 text-center'>
    <span className={CHIP_CLASS[status.tone] || CHIP_CLASS.neutral}>{status.label}</span>
    <p className='text-body-sm text-fg-secondary'>
      {market.isResolved
        ? 'This market has been resolved. Trading is closed.'
        : `Trading closed ${market.resolutionDateTime ? formatDate(market.resolutionDateTime) : ''}. The steward will resolve it soon.`}
    </p>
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
  refetchData,
}) {
  const safeMarket = market ?? {};
  const safeCreator = creator ?? {};
  const marketId = marketIdProp ?? safeMarket.id;
  const creatorUsername = safeMarket.creatorUsername ?? safeCreator.username ?? 'unknown';
  const stewardUsername = stewardUsernameFor(safeMarket, creatorUsername);
  const { yesLabel, noLabel } = useMarketLabels(safeMarket);
  const status = statusFor(safeMarket);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [sheetOutcome, setSheetOutcome] = useState(undefined);
  const delta = useMemo(() => dayChange(probabilityChanges, currentProbability), [probabilityChanges, currentProbability]);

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
        refetchData={refetchData}
      />
    );
  }

  const refresh = () => {
    refetchData?.();
    setRefreshTrigger((n) => n + 1);
  };
  const handleTransactionSuccess = () => {
    setSheetOutcome(undefined);
    refresh();
  };

  const isOpen = !safeMarket.isResolved && safeMarket.resolutionDateTime && new Date(safeMarket.resolutionDateTime) > new Date();
  const isSteward = Boolean(username) && String(username).trim() === String(stewardUsername || '').trim();
  const canResolve = !safeMarket.isResolved && isSteward && Boolean(token);
  const canAmend =
    isLoggedIn &&
    token &&
    !safeMarket.isResolved &&
    ['proposed', 'published', 'active', ''].includes(String(safeMarket.lifecycleStatus || safeMarket.status || '').toLowerCase()) &&
    isSteward;
  const freshnessAt = freshness?.generatedAt ? new Date(freshness.generatedAt) : null;
  const tradeProps = { marketId, market: safeMarket, token, onTransactionSuccess: handleTransactionSuccess, currentProbability };

  return (
    <>
      <div className='xl:grid xl:grid-cols-[minmax(0,1fr)_21.5rem] xl:items-start xl:gap-8'>
        <article className='min-w-0 space-y-8'>
          <header className='space-y-3'>
            <Link to='/markets' className='inline-flex items-center gap-1 rounded-sm text-body-sm text-fg-muted hover:text-fg'>
              <Icon name='arrowLeft' size={16} />
              Markets
            </Link>
            {(status.tone !== 'open' || safeMarket.tags?.length > 0) && (
              <div className='flex flex-wrap items-center gap-2'>
                {status.tone !== 'open' && <span className={CHIP_CLASS[status.tone] || CHIP_CLASS.neutral}>{status.label}</span>}
                <MarketTagChips tags={safeMarket.tags || []} />
              </div>
            )}
            <h1 className='text-h1 font-bold text-fg wrap-anywhere'>{safeMarket.questionTitle}</h1>
            <div className='flex flex-wrap items-center gap-x-3 gap-y-2 text-body-sm text-fg-muted'>
              <Link to={`/user/${creatorUsername}`} className='inline-flex items-center gap-2 rounded-sm hover:text-fg'>
                <Avatar emoji={creatorEmoji(safeCreator)} name={creatorUsername} size={24} />
                <span>@{creatorUsername}</span>
              </Link>
              <StewardTag username={stewardUsername} creatorUsername={creatorUsername} />
            </div>
          </header>

          <ResolutionAlert isResolved={safeMarket.isResolved} resolutionResult={safeMarket.resolutionResult} market={safeMarket} />

          <section aria-labelledby='chance-heading' className='panel panel-pad'>
            <h2 id='chance-heading' className='sr-only'>
              Chance over time
            </h2>
            <div className='mb-4 flex flex-wrap items-end gap-x-3 gap-y-1'>
              <p className='flex items-baseline gap-2'>
                <span className='text-num-hero font-bold tabular text-fg'>{formatProbability(currentProbability, { open: isOpen })}</span>
                <span className='text-body text-fg-secondary'>
                  chance of <span className='font-semibold text-yes'>{yesLabel}</span>
                </span>
              </p>
              {delta !== null && (
                <p className='pb-1.5 text-caption text-fg-muted'>
                  <Delta points={delta} /> past 24h
                </p>
              )}
            </div>
            <MarketChart
              data={probabilityChanges}
              currentProbability={currentProbability}
              closeDateTime={safeMarket.resolutionDateTime}
              yesLabel={yesLabel}
              noLabel={noLabel}
            />
          </section>

          <dl className='grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4'>
            <Stat label='Traders'>{formatNumber(numUsers)}</Stat>
            <Stat label='Volume'>
              <CoinAmount value={Math.round(totalVolume || 0)} compact />
            </Stat>
            <Stat label={safeMarket.isResolved ? 'Resolved' : isOpen ? 'Closes' : 'Closed'}>
              <span title={safeMarket.resolutionDateTime ? formatDateTime(safeMarket.resolutionDateTime) : undefined}>
                {safeMarket.resolutionDateTime ? (isOpen ? formatRelative(safeMarket.resolutionDateTime) : formatDate(safeMarket.resolutionDateTime)) : '—'}
              </span>
            </Stat>
            {marketDust > 0 ? (
              <Stat label='Dust'>
                <CoinAmount value={marketDust} />
              </Stat>
            ) : (
              <Stat label='Created'>{safeMarket.createdAt ? formatDate(safeMarket.createdAt) : '—'}</Stat>
            )}
          </dl>

          {canResolve && (
            <div className='flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-subtle bg-surface-1 px-4 py-3'>
              <p className='text-body-sm text-fg-secondary'>You’re the steward of this market.</p>
              <ResolveModalButton marketId={marketId} token={token} market={safeMarket} onResolved={refresh} />
            </div>
          )}

          <MarketAbout description={safeMarket.description ?? ''} amendments={descriptionAmendments} canAmend={canAmend} token={token} marketId={marketId} />

          <section aria-label='Activity'>
            <ActivityTabs marketId={marketId} market={safeMarket} refreshTrigger={refreshTrigger} />
          </section>

          {freshnessAt && !Number.isNaN(freshnessAt.getTime()) && (
            <p className='text-caption text-fg-muted'>
              Figures on this page were generated at {freshnessAt.toLocaleTimeString()}. Trade confirmations are authoritative.
            </p>
          )}
        </article>

        <aside aria-label='Trade' className='hidden xl:sticky xl:top-8 xl:block'>
          <div className='panel panel-pad'>
            {isOpen ? <TradeTabs {...tradeProps} /> : <TradeClosedCard market={safeMarket} status={status} />}
          </div>
        </aside>
      </div>

      {isOpen && (
        <>
          <div className='h-16 xl:hidden' aria-hidden='true' />
          <MarketTradeBar isLoggedIn={Boolean(token)} yesLabel={yesLabel} noLabel={noLabel} probability={currentProbability} onPick={setSheetOutcome} />
          <TradeSheet open={sheetOutcome !== undefined} outcome={sheetOutcome} onClose={() => setSheetOutcome(undefined)} title={safeMarket.questionTitle} {...tradeProps} />
        </>
      )}
    </>
  );
}

export default MarketDetailsTable;
