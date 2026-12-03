import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../loaders/LoadingSpinner';
import GroupedMarketChart, { MAX_SERIES, answerProbability } from '../charts/GroupedMarketChart';
import MarketTagChips from '../markets/MarketTagChips';
import StewardTag, { stewardUsernameFor } from '../markets/StewardTag';
import { creatorEmoji as emojiFor } from '../markets/MarketList';
import TradeTabs from '../tabs/TradeTabs';
import Dialog from '../ui/Dialog';
import Icon from '../ui/Icon';
import { toast } from '../ui/Toast';
import { Avatar, CHIP_CLASS, CoinAmount } from '../ui/Market';
import { InlineAlert } from '../trade/TradeFields';
import GroupedAnswers from '../marketGroups/GroupedAnswers';
import GroupedActivityTabs, { withRateLimitRetry } from '../marketGroups/GroupedActivity';
import GroupedResolveDialog from '../marketGroups/GroupedResolveDialog';
import { AddAnswerForm, AnswerReview, GroupAmendmentForm } from '../marketGroups/GroupedStewardTools';
import MarketAbout from './MarketAbout';
import { LoginToTrade, TradeBarShell } from './MarketTradeBar';
import { openLogin } from '../modals/login/LoginModal';
import { resolveMarketGroup } from '../modals/resolution/ResolveUtils';
import { summarizeGroupedResolutions } from '../../helpers/marketGroups';
import { getMarketGroupDetails } from '../../api/marketsApi';
import useFrontendConfig from '../../hooks/useFrontendConfig';
import { formatDate, formatDateTime, formatNumber, formatProbability, formatRelative } from '../../utils/format';

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const answerLabelFor = (answer) => answer?.answerLabel || `Answer ${Number(answer?.displayOrder || 0) + 1}`;

const childDescriptionAmendments = (answer) => {
  const amendments = answer?.descriptionAmendments || answer?.DescriptionAmendments || [];
  return Array.isArray(amendments) ? amendments : [];
};

const uniqueTagsBySlug = (answers = []) => {
  const seen = new Set();
  const tags = [];
  answers.forEach((answer) => {
    (answer?.market?.market?.tags || []).forEach((tag) => {
      const key = tag?.slug || tag?.id || tag?.displayName;
      if (!key || seen.has(key)) return;
      seen.add(key);
      tags.push(tag);
    });
  });
  return tags;
};

// The same amendment is stored once per answer; collapse them back into one entry.
const uniqueGroupedAmendments = (answers = []) => {
  const grouped = new Map();
  answers.forEach((answer) => {
    (answer.descriptionAmendments || []).forEach((amendment) => {
      const approvedAt = amendment.approvedAt || amendment.ApprovedAt || '';
      const approvedDate = approvedAt ? new Date(approvedAt) : null;
      const approvedKey = approvedDate && !Number.isNaN(approvedDate.getTime()) ? String(Math.floor(approvedDate.getTime() / 1000)) : String(approvedAt || '');
      const body = String(amendment.body || amendment.Body || '').trim();
      const createdBy = String(amendment.createdBy || amendment.CreatedBy || '').trim();
      const key = [body, createdBy, approvedKey].join('|');
      if (!key.replace(/\|/g, '').trim() || grouped.has(key)) return;
      grouped.set(key, { id: key, body, createdBy, approvedAt });
    });
  });
  return [...grouped.values()];
};

// Logged-out visitors still see which answers are open; the trade action asks them to log in.
const isOpenForTrading = (market) => {
  if (market?.isResolved) return false;
  const lifecycle = String(market?.lifecycleStatus || '').toLowerCase();
  const status = String(market?.status || '').toLowerCase();
  if (lifecycle && lifecycle !== 'published') return false;
  if (status && status !== 'active') return false;
  const closeDate = market?.resolutionDateTime ? new Date(market.resolutionDateTime) : null;
  return Boolean(closeDate && !Number.isNaN(closeDate.getTime()) && closeDate > new Date());
};

const Stat = ({ label, children }) => (
  <div className='min-w-0'>
    <dt className='text-caption text-fg-muted'>{label}</dt>
    <dd className='mt-0.5 truncate text-body font-semibold text-fg'>{children}</dd>
  </div>
);

const GroupedResolutionAlert = ({ summary }) => {
  if (!summary?.isResolved) return null;
  const yesAnswers = Array.isArray(summary.yesAnswers) ? summary.yesAnswers : [];
  const tone = yesAnswers.length ? 'border-yes/40 bg-yes-subtle' : summary.naResolved ? 'border-border-subtle bg-surface-2' : 'border-no/40 bg-no-subtle';
  const headline = summary.naResolved
    ? 'Resolved N/A'
    : yesAnswers.length === 1
      ? `Resolved: ${yesAnswers[0]}`
      : yesAnswers.length > 1
        ? `Resolved Yes: ${yesAnswers.join(', ')}`
        : 'Resolved with no winning answer';
  return (
    <div role='status' className={`flex items-start gap-3 rounded-md border px-4 py-3 ${tone}`}>
      <Icon name='check' size={20} className={`mt-0.5 shrink-0 ${yesAnswers.length ? 'text-yes' : 'text-fg-muted'}`} />
      <div className='min-w-0'>
        <p className='text-body-sm font-semibold text-fg wrap-anywhere'>{headline}</p>
        <p className='text-body-sm text-fg-secondary'>
          {summary.naResolved ? 'Every answer was refunded.' : 'Trading has ended and positions have been paid out.'}
        </p>
      </div>
    </div>
  );
};

const GroupedTradePanel = ({ answers, selectedId, onSelect, outcome, token, onTransactionSuccess }) => {
  const selectId = useId();
  const answer = answers.find((a) => Number(a.marketId) === Number(selectedId)) || answers[0];
  if (!answer) return null;
  const market = answer?.market?.market || {};
  const open = isOpenForTrading(market);
  return (
    <div data-trade-zone className='space-y-4'>
      <div>
        <label htmlFor={selectId} className='field-label'>
          Answer
        </label>
        <select id={selectId} className='input' value={answer.marketId} onChange={(e) => onSelect(Number(e.target.value))}>
          {answers.map((a) => {
            const m = a?.market?.market || {};
            return (
              <option key={a.marketId} value={a.marketId} disabled={!isOpenForTrading(m)}>
                {answerLabelFor(a)} · {formatProbability(answerProbability(a), { open: !m.isResolved })}
                {isOpenForTrading(m) ? '' : ' · closed'}
              </option>
            );
          })}
        </select>
      </div>
      {open ? (
        <TradeTabs
          key={`${answer.marketId}-${outcome || ''}`}
          marketId={answer.marketId}
          market={market}
          token={token}
          initialOutcome={outcome || null}
          currentProbability={answerProbability(answer)}
          onTransactionSuccess={onTransactionSuccess}
        />
      ) : (
        <p className='text-body-sm text-fg-secondary'>This answer is not open for trading.</p>
      )}
    </div>
  );
};

export default function GroupedMarketDetailsLayout({ marketGroup, fallbackMarket, creator, isLoggedIn, token, username, usertype, moderatorStatus, refetchData }) {
  const { frontendConfig } = useFrontendConfig();
  const [groupData, setGroupData] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedTradeMarketId, setSelectedTradeMarketId] = useState(0);
  const [tradeOutcome, setTradeOutcome] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolveMode, setResolveMode] = useState('exclusive_yes');
  const [winningMarketId, setWinningMarketId] = useState(0);
  const [manualResolutions, setManualResolutions] = useState({});
  const [resolveError, setResolveError] = useState('');
  const [resolvingGroup, setResolvingGroup] = useState(false);
  const hasLoadedGroupRef = useRef(false);
  const currentGroupIdRef = useRef(null);
  const asideRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    const currentGroupId = marketGroup?.id;
    if (currentGroupIdRef.current !== currentGroupId) {
      currentGroupIdRef.current = currentGroupId;
      hasLoadedGroupRef.current = false;
    }
    const loadGroup = async () => {
      if (!hasLoadedGroupRef.current) {
        setLoading(true);
        setError('');
      }
      try {
        const data = await withRateLimitRetry(() => getMarketGroupDetails(marketGroup.id));
        const rawAnswers = [...(data?.answers || [])].sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0));
        if (ignore) return;
        setGroupData(data);
        setAnswers(rawAnswers.map((answer) => ({ ...answer, descriptionAmendments: childDescriptionAmendments(answer) })));
        hasLoadedGroupRef.current = true;
        setError('');
      } catch (err) {
        if (ignore) return;
        if (!hasLoadedGroupRef.current) setError(err.message || 'Failed to load grouped market.');
        else console.warn('[grouped-market] background refresh failed', err);
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    if (marketGroup?.id) loadGroup();
    return () => {
      ignore = true;
    };
  }, [marketGroup?.id, refreshKey]);

  useEffect(() => {
    if (!answers.length) {
      setWinningMarketId(0);
      setManualResolutions({});
      setSelectedTradeMarketId(0);
      return;
    }
    setWinningMarketId((current) => current || answers[0]?.marketId || 0);
    setSelectedTradeMarketId((current) => {
      if (answers.some((a) => Number(a.marketId) === Number(current))) return current;
      const firstOpen = answers.find((a) => isOpenForTrading(a?.market?.market || {}));
      return firstOpen?.marketId || answers[0]?.marketId || 0;
    });
    setManualResolutions((current) => {
      const next = {};
      answers.forEach((a) => {
        next[a.marketId] = current[a.marketId] || 'NO';
      });
      return next;
    });
  }, [answers]);

  const group = groupData?.group || marketGroup || {};
  const groupId = group.id || marketGroup.id;
  const groupCreator = groupData?.creator || creator || {};
  const creatorUsername = group.creatorUsername || groupCreator.username || fallbackMarket.creatorUsername || 'unknown';
  const tags = useMemo(() => uniqueTagsBySlug(answers), [answers]);
  const aggregate = useMemo(
    () => ({
      users: Math.max(0, ...answers.map((a) => toNumber(a?.summary?.numUsers ?? a?.market?.numUsers))),
      volume: answers.reduce((sum, a) => sum + toNumber(a?.summary?.totalVolume ?? a?.market?.totalVolume), 0),
      dust: answers.reduce((sum, a) => sum + toNumber(a?.summary?.marketDust ?? a?.market?.marketDust), 0),
    }),
    [answers]
  );
  const closeDate = fallbackMarket?.resolutionDateTime || group?.resolutionDateTime;
  const sortedAnswers = answers;
  const descriptionAmendments = useMemo(() => uniqueGroupedAmendments(sortedAnswers), [sortedAnswers]);
  const resolutionSummary = useMemo(
    () =>
      summarizeGroupedResolutions(
        sortedAnswers.map((a) => ({
          marketId: a.marketId,
          answerLabel: answerLabelFor(a),
          isResolved: Boolean(a?.market?.market?.isResolved),
          resolutionResult: a?.market?.market?.resolutionResult,
        }))
      ),
    [sortedAnswers]
  );
  // Chart colours go to the leading answers by chance, so the list can reuse them.
  const seriesIndexById = useMemo(() => {
    const ranked = [...sortedAnswers].sort((a, b) => answerProbability(b) - answerProbability(a)).slice(0, MAX_SERIES);
    return new Map(ranked.map((a, i) => [Number(a.marketId), i]));
  }, [sortedAnswers]);

  const lifecycle = String(group.lifecycleStatus || '').toLowerCase();
  const anyOpenAnswer = sortedAnswers.some((a) => isOpenForTrading(a?.market?.market || {}));
  const anyResolved = sortedAnswers.some((a) => a?.market?.market?.isResolved);
  const allUnresolved = sortedAnswers.every((a) => !a?.market?.market?.isResolved);
  const isClosedByDate = closeDate && new Date(closeDate) <= new Date();
  const status = anyResolved || lifecycle === 'resolved'
    ? { label: 'Resolved', tone: 'neutral' }
    : lifecycle === 'proposed'
      ? { label: 'Awaiting approval', tone: 'warning' }
      : lifecycle === 'closed' || isClosedByDate
        ? { label: 'Closed', tone: 'warning' }
        : null;

  const groupStewardUsername = stewardUsernameFor({ stewardUsername: group.stewardUsername || fallbackMarket?.stewardUsername, creatorUsername }, creatorUsername);
  const isSteward = String(username || '').trim() === String(groupStewardUsername || '').trim();
  const isActiveModerator = usertype === 'MODERATOR' && moderatorStatus === 'active';
  const isFutureClose = closeDate && new Date(closeDate) > new Date();
  const canProposeDescriptionAmendment =
    isLoggedIn && token && isSteward && sortedAnswers.length > 0 && isFutureClose && !['rejected', 'resolved', 'cancelled'].includes(lifecycle);
  const canProposeAnswerAddition =
    isLoggedIn && token && isActiveModerator && sortedAnswers.length > 0 && isFutureClose && lifecycle === 'published' && allUnresolved;
  const canManageAnswerAdditions = canProposeAnswerAddition && isSteward;
  const canResolveGroup = isLoggedIn && token && sortedAnswers.length > 0 && isSteward && lifecycle === 'published' && allUnresolved;
  const addAnswerCost = toNumber(frontendConfig?.marketGroups?.multipleChoiceBinary?.addAnswerCost, 0);

  const refreshGroup = () => {
    setRefreshKey((n) => n + 1);
    refetchData?.();
  };

  const handleTransactionSuccess = () => {
    setSheetOpen(false);
    setRefreshKey((n) => n + 1);
  };

  const pickAnswer = (marketId, outcome = null) => {
    if (!token) {
      openLogin();
      return;
    }
    setSelectedTradeMarketId(marketId);
    setTradeOutcome(outcome);
    if (window.matchMedia('(min-width: 1280px)').matches) {
      asideRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      asideRef.current?.querySelector('select')?.focus({ preventScroll: true });
    } else {
      setSheetOpen(true);
    }
  };

  const submitGroupResolution = async () => {
    setResolveError('');
    if (!canResolveGroup) {
      setResolveError('You are not allowed to resolve this grouped market.');
      return;
    }
    const payload =
      resolveMode === 'exclusive_yes'
        ? { mode: 'exclusive_yes', winningMarketId: Number(winningMarketId) }
        : resolveMode === 'na'
          ? { mode: 'na' }
          : { mode: 'manual', resolutions: sortedAnswers.map((a) => ({ marketId: a.marketId, resolution: manualResolutions[a.marketId] || 'NO' })) };
    setResolvingGroup(true);
    try {
      await resolveMarketGroup(groupId, token, payload);
      setShowResolveModal(false);
      refreshGroup();
      toast('Market resolved. Positions have been paid out.');
    } catch (err) {
      setResolveError(err.message || 'Unable to resolve grouped market.');
    } finally {
      setResolvingGroup(false);
    }
  };

  if (loading) return <LoadingSpinner label='Loading market' />;
  if (error) return <InlineAlert>{error}</InlineAlert>;

  const title = group.questionTitle || marketGroup.questionTitle || fallbackMarket.questionTitle;
  const tradePanelProps = {
    answers: sortedAnswers,
    selectedId: selectedTradeMarketId,
    onSelect: (id) => {
      setSelectedTradeMarketId(id);
      setTradeOutcome(null);
    },
    outcome: tradeOutcome,
    token,
    onTransactionSuccess: handleTransactionSuccess,
  };

  return (
    <>
      <div className='xl:grid xl:grid-cols-[minmax(0,1fr)_21.5rem] xl:items-start xl:gap-8'>
        <article className='min-w-0 space-y-8'>
          <header className='space-y-3'>
            <Link to='/markets' className='inline-flex items-center gap-1 rounded-sm text-body-sm text-fg-muted hover:text-fg'>
              <Icon name='arrowLeft' size={16} />
              Markets
            </Link>
            {(status || tags.length > 0) && (
              <div className='flex flex-wrap items-center gap-2'>
                {status && <span className={CHIP_CLASS[status.tone]}>{status.label}</span>}
                <MarketTagChips tags={tags} />
              </div>
            )}
            <h1 className='text-h1 font-bold text-fg wrap-anywhere'>{title}</h1>
            <div className='flex flex-wrap items-center gap-x-3 gap-y-2 text-body-sm text-fg-muted'>
              <Link to={`/user/${creatorUsername}`} className='inline-flex items-center gap-2 rounded-sm hover:text-fg'>
                <Avatar emoji={emojiFor(groupCreator)} name={creatorUsername} size={24} />
                <span>@{creatorUsername}</span>
              </Link>
              <StewardTag username={groupStewardUsername} creatorUsername={creatorUsername} />
            </div>
          </header>

          <GroupedResolutionAlert summary={resolutionSummary} />

          <section aria-labelledby='group-chance-heading' className='panel panel-pad'>
            <h2 id='group-chance-heading' className='sr-only'>
              Chance over time
            </h2>
            <GroupedMarketChart answers={sortedAnswers} />
          </section>

          <GroupedAnswers
            answers={sortedAnswers}
            labelFor={answerLabelFor}
            probabilityFor={answerProbability}
            seriesIndexFor={(a) => seriesIndexById.get(Number(a.marketId)) ?? -1}
            isTradable={(a) => isOpenForTrading(a?.market?.market || {})}
            onPick={pickAnswer}
          />

          <dl className='grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4'>
            <Stat label='Traders'>{formatNumber(aggregate.users)}</Stat>
            <Stat label='Volume'>
              <CoinAmount value={Math.round(aggregate.volume)} compact />
            </Stat>
            <Stat label={anyResolved ? 'Resolved' : isFutureClose ? 'Closes' : 'Closed'}>
              <span title={closeDate ? formatDateTime(closeDate) : undefined}>{closeDate ? (isFutureClose ? formatRelative(closeDate) : formatDate(closeDate)) : '—'}</span>
            </Stat>
            {aggregate.dust > 0 ? (
              <Stat label='Dust'>
                <CoinAmount value={aggregate.dust} />
              </Stat>
            ) : (
              <Stat label='Answers'>{formatNumber(sortedAnswers.length)}</Stat>
            )}
          </dl>

          {(canResolveGroup || canManageAnswerAdditions || canProposeAnswerAddition || canProposeDescriptionAmendment) && (
            <section aria-labelledby='steward-heading' className='space-y-3'>
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <h2 id='steward-heading' className='section-title'>
                  {isSteward ? 'Steward tools' : 'Moderator tools'}
                </h2>
                {canResolveGroup && (
                  <button type='button' className='btn btn-secondary' onClick={() => setShowResolveModal(true)}>
                    <Icon name='check' size={18} />
                    Resolve market
                  </button>
                )}
              </div>
              {canManageAnswerAdditions && <AnswerReview groupId={groupId} token={token} initialAutoApprove={group.autoApproveAnswerAdditions} onChanged={refreshGroup} />}
              {canProposeAnswerAddition && (
                <AddAnswerForm
                  groupId={groupId}
                  token={token}
                  canManage={canManageAnswerAdditions}
                  autoApprove={Boolean(group.autoApproveAnswerAdditions)}
                  cost={addAnswerCost}
                  onAdded={refreshGroup}
                />
              )}
              {canProposeDescriptionAmendment && <GroupAmendmentForm token={token} answers={sortedAnswers} />}
            </section>
          )}

          <MarketAbout description={group.description || ''} amendments={descriptionAmendments} canAmend={false} />

          <section aria-label='Activity'>
            <GroupedActivityTabs groupId={groupId} token={token} refreshTrigger={refreshKey} />
          </section>
        </article>

        <aside ref={asideRef} aria-label='Trade' className='hidden xl:sticky xl:top-8 xl:block'>
          <div className='panel panel-pad'>
            {!token ? (
              <div className='space-y-3 text-center'>
                <p className='text-body-sm text-fg-secondary'>Log in to trade on this market.</p>
                <LoginToTrade />
              </div>
            ) : anyOpenAnswer ? (
              <GroupedTradePanel {...tradePanelProps} />
            ) : (
              <div className='space-y-2 text-center'>
                {status && <span className={CHIP_CLASS[status.tone]}>{status.label}</span>}
                <p className='text-body-sm text-fg-secondary'>No answers are open for trading.</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {anyOpenAnswer && (
        <>
          <div className='h-16 xl:hidden' aria-hidden='true' />
          <TradeBarShell>
            {token ? (
              <button type='button' className='btn w-full bg-fg text-canvas hover:bg-fg-secondary' onClick={() => pickAnswer(selectedTradeMarketId)}>
                Trade an answer
              </button>
            ) : (
              <LoginToTrade />
            )}
          </TradeBarShell>
          <Dialog open={sheetOpen} onClose={() => setSheetOpen(false)} title='Trade' description={title} variant='sheet' size='sm'>
            <GroupedTradePanel {...tradePanelProps} />
          </Dialog>
        </>
      )}

      <GroupedResolveDialog
        open={showResolveModal}
        onClose={() => setShowResolveModal(false)}
        answers={sortedAnswers}
        mode={resolveMode}
        onModeChange={setResolveMode}
        winningMarketId={winningMarketId}
        onWinnerChange={setWinningMarketId}
        manualResolutions={manualResolutions}
        onManualChange={(id, v) => setManualResolutions((c) => ({ ...c, [id]: v }))}
        error={resolveError}
        submitting={resolvingGroup}
        onSubmit={submitGroupResolution}
        labelFor={answerLabelFor}
      />
    </>
  );
}
