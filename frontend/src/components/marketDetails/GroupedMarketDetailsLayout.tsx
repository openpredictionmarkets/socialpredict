import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import LoadingSpinner from '../loaders/LoadingSpinner';
import { MAX_SERIES, answerProbability } from '../charts/GroupedMarketChart';
import ProbabilityChart, { SERIES } from '../charts/ProbabilityChart';
import { stewardUsernameFor } from '../markets/StewardTag';
import { creatorEmoji as emojiFor } from '../markets/MarketList';
import TradeTabs from '../tabs/TradeTabs';
import Dialog from '../ui/Dialog';
import Icon from '../ui/Icon';
import { toast } from '../ui/Toast';
import { CoinAmount } from '../ui/Market';
import { InlineAlert } from '../trade/TradeFields';
import GroupedAnswers from '../marketGroups/GroupedAnswers';
import GroupedActivityTabs from '../marketGroups/GroupedActivity';
import GroupedResolveDialog from '../marketGroups/GroupedResolveDialog';
import { AddAnswerForm, AnswerReview, GroupAmendmentForm } from '../marketGroups/GroupedStewardTools';
import MarketAbout from './MarketAbout';
import { LoginToTrade, TradeBarShell } from './MarketTradeBar';
import { ClosedTicket, DetailHeader, PANEL, RelatedMarkets, TicketCard, useRelated, useTradeIntent } from './DetailKit';
import { historyFromDetails, pct } from '../markets/MarketKit';
import { topicForMarket } from '../markets/topics';
import useMediaQuery from '../../hooks/useMediaQuery';
import { openLogin } from '../modals/login/LoginModal';
import { resolveMarketGroup } from '../modals/resolution/ResolveUtils';
import { summarizeGroupedResolutions } from '../../helpers/marketGroups';
import { getJson } from '../../api/queryFetch';
import { invalidateAfterResolve, queryKeys } from '../../api/queryKeys';
import useFrontendConfig from '../../hooks/useFrontendConfig';
import { formatDate, formatNumber, formatProbability } from '../../utils/format';
import type { ComponentProps, ReactNode } from 'react';
import type { Creator, Market, MarketDescriptionAmendment, MarketGroup, MarketGroupAnswer, MarketGroupDetails, MarketGroupLink, MarketTag } from '../../api/types';
import type { AnswerResolution, GroupResolveMode } from '../marketGroups/GroupedResolveDialog';
import type { ChartAnswer } from '../charts/GroupedMarketChart';
import type { MarketOverview } from '../../api/types';
import type { NormalizedCreator, NormalizedMarket, NormalizedMarketGroupLink } from '../../hooks/useMarketDetails';

type Side = 'YES' | 'NO';

// The backend sends camelCase keys, no answer summary and no initialProbability on answer markets;
// the PascalCase, summary and initialProbability reads below are fallbacks it never takes.
type LooseAmendment = MarketDescriptionAmendment & { ApprovedAt?: string; Body?: string; CreatedBy?: string };
type RawAnswer = Omit<MarketGroupAnswer, 'market'> & {
  market?: Omit<MarketOverview, 'market'> & { market: Market & { initialProbability?: number } };
  DescriptionAmendments?: LooseAmendment[];
  summary?: NonNullable<ChartAnswer['summary']> & { numUsers?: number; totalVolume?: number; marketDust?: number };
};
type GroupDetailsBody = Omit<MarketGroupDetails, 'answers'> & { answers: RawAnswer[] };
type GroupAnswer = ReturnType<typeof selectGroup>['answers'][number];
type DetailStatus = ComponentProps<typeof ClosedTicket>['status'];

interface GroupedTradePanelProps {
  answers: GroupAnswer[];
  selectedId: number;
  onSelect: (id: number) => void;
  outcome: Side | null;
  token: string | null | undefined;
  onTransactionSuccess: () => void;
}

interface GroupedMarketDetailsLayoutProps {
  marketGroup: NormalizedMarketGroupLink;
  fallbackMarket: NormalizedMarket;
  creator: NormalizedCreator | null;
  isLoggedIn: boolean;
  token: string | null | undefined;
  username: string | null | undefined;
  usertype?: string | null;
  moderatorStatus?: string | null;
}

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const answerLabelFor = (answer: GroupAnswer | null | undefined) => answer?.answerLabel || `Answer ${Number(answer?.displayOrder || 0) + 1}`;

const childDescriptionAmendments = (answer: RawAnswer | null | undefined): LooseAmendment[] => {
  const amendments = answer?.descriptionAmendments || answer?.DescriptionAmendments || [];
  return Array.isArray(amendments) ? amendments : [];
};

const uniqueTagsBySlug = (answers: GroupAnswer[] = []) => {
  const seen = new Set<string | number>();
  const tags: MarketTag[] = [];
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
const uniqueGroupedAmendments = (answers: GroupAnswer[] = []) => {
  const grouped = new Map<string, { id: string; body: string; createdBy: string; approvedAt: string }>();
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
const isOpenForTrading = (market: Partial<Market> | null | undefined) => {
  if (market?.isResolved) return false;
  const lifecycle = String(market?.lifecycleStatus || '').toLowerCase();
  const status = String(market?.status || '').toLowerCase();
  if (lifecycle && lifecycle !== 'published') return false;
  if (status && status !== 'active') return false;
  const closeDate = market?.resolutionDateTime ? new Date(market.resolutionDateTime) : null;
  return Boolean(closeDate && !Number.isNaN(closeDate.getTime()) && closeDate > new Date());
};

const Fact = ({ label, children }: { label: ReactNode; children?: ReactNode }) => (
  <div className='min-w-0'>
    <dt className='text-caption text-fg-muted'>{label}</dt>
    <dd className='mt-0.5 truncate text-body-sm font-semibold text-fg'>{children}</dd>
  </div>
);

const GroupedResolutionAlert = ({ summary }: { summary: ReturnType<typeof summarizeGroupedResolutions> }) => {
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
    <div role='status' className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${tone}`}>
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

const GroupedTradePanel = ({ answers, selectedId, onSelect, outcome, token, onTransactionSuccess }: GroupedTradePanelProps) => {
  const selectId = useId();
  const answer = answers.find((a) => Number(a.marketId) === Number(selectedId)) || answers[0];
  if (!answer) return null;
  const market: Partial<Market> = answer?.market?.market || {};
  const open = isOpenForTrading(market);
  return (
    <div data-trade-zone className='space-y-4'>
      <div>
        <label htmlFor={selectId} className='field-label'>
          Answer
        </label>
        <select id={selectId} className='input' value={answer.marketId} onChange={(e) => onSelect(Number(e.target.value))}>
          {answers.map((a) => {
            const m: Partial<Market> = a?.market?.market || {};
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
        <ClosedTicket>This answer is not open for trading.</ClosedTicket>
      )}
    </div>
  );
};

const EMPTY_ANSWERS: GroupAnswer[] = [];

// Stable, so TanStack memoises the result and `answers` keeps its identity between renders.
const selectGroup = (data: GroupDetailsBody) => ({
  ...data,
  answers: [...(data?.answers || [])]
    .sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0))
    .map((answer) => ({ ...answer, descriptionAmendments: childDescriptionAmendments(answer) })),
});

export default function GroupedMarketDetailsLayout({ marketGroup, fallbackMarket, creator, isLoggedIn, token, username, usertype, moderatorStatus }: GroupedMarketDetailsLayoutProps) {
  const { frontendConfig } = useFrontendConfig();
  const queryClient = useQueryClient();
  const groupQuery = useQuery({
    queryKey: queryKeys.groupData(marketGroup?.id),
    queryFn: ({ signal }) =>
      getJson<GroupDetailsBody>(`/v0/market-groups/${marketGroup.id}`, {
        signal,
        reasonMessages: { RATE_LIMITED: 'Grouped market details are loading. Wait a moment and try again.' },
        fallbackMessage: 'Failed to fetch market group details.',
      }),
    select: selectGroup,
    enabled: Boolean(marketGroup?.id),
  });
  const groupData = groupQuery.data ?? null;
  const answers = groupQuery.data?.answers ?? EMPTY_ANSWERS;
  const loading = groupQuery.isPending;
  // A failed background refresh keeps the answers already shown.
  const error = groupQuery.isError && !groupQuery.data ? groupQuery.error.message || 'Failed to load grouped market.' : '';
  const intent = useTradeIntent();
  const wide = useMediaQuery('(min-width: 1024px)');
  const [selectedTradeMarketId, setSelectedTradeMarketId] = useState(() => intent.answer || Number(fallbackMarket?.id) || 0);
  const [tradeOutcome, setTradeOutcome] = useState(intent.side);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolveMode, setResolveMode] = useState<GroupResolveMode>('exclusive_yes');
  const [winningMarketId, setWinningMarketId] = useState(0);
  const [manualResolutions, setManualResolutions] = useState<Record<number, AnswerResolution>>({});
  const [resolveError, setResolveError] = useState('');
  const [resolvingGroup, setResolvingGroup] = useState(false);
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!answers.length) {
      setWinningMarketId(0);
      setManualResolutions({});
      return;
    }
    setWinningMarketId((current) => current || answers[0]?.marketId || 0);
    setSelectedTradeMarketId((current) => {
      const wanted = answers.find((a) => Number(a.marketId) === Number(current) && isOpenForTrading(a?.market?.market || {}));
      if (wanted) return wanted.marketId;
      const firstOpen = answers.find((a) => isOpenForTrading(a?.market?.market || {}));
      return firstOpen?.marketId || answers[0]?.marketId || 0;
    });
    setManualResolutions((current) => {
      const next: Record<number, AnswerResolution> = {};
      answers.forEach((a) => {
        next[a.marketId] = current[a.marketId] || 'NO';
      });
      return next;
    });
  }, [answers]);

  // A card's answer shortcut lands here with ?side; phones open the trade sheet once answers load.
  useEffect(() => {
    if (intent.side && token && !wide && answers.length) setSheetOpen(true);
  }, [intent.side, token, wide, answers.length]);

  // The page's group link has a nullable id; a loaded market group always has one.
  const group: Partial<Omit<MarketGroup, 'id'>> & { id?: number | null } = groupData?.group || marketGroup || {};
  // The details page renders this layout only for a market with a group id.
  const groupId = (group.id || marketGroup.id)!;
  const groupCreator: Partial<Creator> = groupData?.creator || creator || {};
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
  const status: DetailStatus = anyResolved || lifecycle === 'resolved'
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

  // Steward actions (answers added, amendments, approvals) change the group and the market this page sits on.
  const refreshGroup = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.group(groupId) });
    if (fallbackMarket?.id) queryClient.invalidateQueries({ queryKey: queryKeys.market(fallbackMarket.id) });
  };

  // The trade form already invalidated the group and the traded answer.
  const handleTransactionSuccess = () => {
    setSheetOpen(false);
  };

  const pickAnswer = (marketId: number, outcome: Side | null = null) => {
    if (!token) {
      openLogin();
      return;
    }
    setSelectedTradeMarketId(marketId);
    setTradeOutcome(outcome);
    if (window.matchMedia('(min-width: 1024px)').matches) {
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
      sortedAnswers.forEach((a) => queryClient.invalidateQueries({ queryKey: queryKeys.market(a.marketId) }));
      invalidateAfterResolve(queryClient, { marketId: fallbackMarket?.id, groupId });
      toast('Market resolved. Positions have been paid out.');
    } catch (err) {
      setResolveError((err as Error).message || 'Unable to resolve grouped market.');
    } finally {
      setResolvingGroup(false);
    }
  };

  const topicSource = sortedAnswers[0]?.market?.market || fallbackMarket;
  const topic = useMemo(() => topicForMarket({ ...topicSource, tags: topicSource?.tags?.length ? topicSource.tags : tags }), [topicSource, tags]);
  const related = useRelated(topic.slug, '');
  const chartSeries = useMemo(
    () =>
      [...sortedAnswers]
        .sort((x, y) => answerProbability(y) - answerProbability(x))
        .slice(0, MAX_SERIES)
        .map((a) => ({
          label: answerLabelFor(a),
          history: historyFromDetails({
            probabilityChanges: a.probabilityChanges,
            market: { createdAt: group.createdAt || a?.market?.market?.createdAt, initialProbability: a?.market?.market?.initialProbability ?? a.probabilityChanges?.[0]?.probability },
          }),
        }))
        .filter((x) => x.history.length > 1),
    [sortedAnswers, group.createdAt]
  );

  if (loading) return <LoadingSpinner label='Loading market' />;
  if (error) return <InlineAlert>{error}</InlineAlert>;

  const title = group.questionTitle || marketGroup.questionTitle || fallbackMarket.questionTitle;
  const tradePanelProps = {
    answers: sortedAnswers,
    selectedId: selectedTradeMarketId,
    onSelect: (id: number) => {
      setSelectedTradeMarketId(id);
      setTradeOutcome(null);
    },
    outcome: tradeOutcome,
    token,
    onTransactionSuccess: handleTransactionSuccess,
  };
  const selectedAnswer = sortedAnswers.find((a) => Number(a.marketId) === Number(selectedTradeMarketId));
  const relatedCards = related.filter((c) => !sortedAnswers.some((a) => Number(a.marketId) === Number(c.marketId)));

  return (
    <>
      <div className='grid gap-8 lg:grid-cols-[minmax(0,1fr)_23.75rem] lg:items-start'>
        <article className='min-w-0 space-y-6'>
          <DetailHeader
            topic={topic}
            title={title}
            status={status}
            tags={tags}
            volume={aggregate.volume}
            traders={aggregate.users}
            closes={closeDate}
            isOpen={Boolean(isFutureClose) && !anyResolved}
            isResolved={anyResolved}
            creator={creatorUsername}
            creatorEmoji={emojiFor(groupCreator)}
            steward={groupStewardUsername}
          />

          <GroupedResolutionAlert summary={resolutionSummary} />

          <section aria-labelledby='group-chance-heading' className={`${PANEL} p-5 sm:p-6`}>
            <h2 id='group-chance-heading' className='sr-only'>Chance over time</h2>
            {chartSeries.length > 0 && (
              <ul className='mb-4 flex flex-wrap gap-x-5 gap-y-1.5' aria-hidden='true'>
                {chartSeries.map((x, i) => (
                  <li key={x.label} className='flex items-center gap-2 text-body-sm text-fg-secondary'>
                    <span className='h-2.5 w-2.5 rounded-full' style={{ background: SERIES[i] }} />
                    {x.label} <span className='font-semibold tabular-nums text-fg'>{pct(x.history[x.history.length - 1].p)}</span>
                  </li>
                ))}
              </ul>
            )}
            {chartSeries.length > 0 ? (
              <ProbabilityChart series={chartSeries} height={wide ? 300 : 200} label={`Chance over time for the leading answers of ${title}`} />
            ) : (
              <p className='rounded-xl bg-surface-2 px-4 py-10 text-center text-body-sm text-fg-muted'>The chart appears after the first trade.</p>
            )}
          </section>

          <GroupedAnswers
            answers={sortedAnswers}
            labelFor={answerLabelFor}
            probabilityFor={answerProbability}
            seriesIndexFor={(a) => seriesIndexById.get(Number(a.marketId)) ?? -1}
            isTradable={(a) => isOpenForTrading(a?.market?.market || {})}
            onPick={pickAnswer}
            selectedId={wide && token ? selectedTradeMarketId : null}
          />

          {(canResolveGroup || canManageAnswerAdditions || canProposeAnswerAddition || canProposeDescriptionAmendment) && (
            <section aria-labelledby='steward-heading' className={`${PANEL} space-y-4 p-5 sm:p-6`}>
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
                  // Read only for truthiness.
                  canManage={canManageAnswerAdditions as boolean}
                  autoApprove={Boolean(group.autoApproveAnswerAdditions)}
                  cost={addAnswerCost}
                  onAdded={refreshGroup}
                />
              )}
              {canProposeDescriptionAmendment && <GroupAmendmentForm token={token} answers={sortedAnswers} />}
            </section>
          )}

          <section className={`${PANEL} space-y-6 p-5 sm:p-6`}>
            <MarketAbout description={group.description || ''} amendments={descriptionAmendments} canAmend={false} />
            <dl className='grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border-subtle pt-5 sm:grid-cols-4'>
              <Fact label='Created'>{group.createdAt ? formatDate(group.createdAt) : '—'}</Fact>
              <Fact label={anyResolved || !isFutureClose ? 'Closed' : 'Closes'}>{closeDate ? formatDate(closeDate) : '—'}</Fact>
              <Fact label='Answers'>{formatNumber(sortedAnswers.length)}</Fact>
              {aggregate.dust > 0 ? <Fact label='Dust'><CoinAmount value={aggregate.dust} /></Fact> : <Fact label='Volume'><CoinAmount value={Math.round(aggregate.volume)} compact /></Fact>}
            </dl>
          </section>

          <section aria-label='Activity'>
            <GroupedActivityTabs key={groupId} groupId={groupId} token={token} />
          </section>
        </article>

        <aside ref={asideRef} aria-label='Trade and related markets' className='hidden space-y-5 lg:sticky lg:top-[5.75rem] lg:block'>
          <TicketCard topic={topic} title={title} subtitle={selectedAnswer && anyOpenAnswer && token ? answerLabelFor(selectedAnswer) : status?.label || 'Pick an answer'}>
            {!token ? (
              <div className='space-y-3 text-center'>
                <p className='text-body-sm text-fg-secondary'>Log in to trade on this market.</p>
                <LoginToTrade />
              </div>
            ) : anyOpenAnswer ? (
              <GroupedTradePanel {...tradePanelProps} />
            ) : (
              <ClosedTicket status={status}>No answers are open for trading.</ClosedTicket>
            )}
          </TicketCard>
          <RelatedMarkets topic={topic} cards={relatedCards} />
        </aside>
      </div>

      {anyOpenAnswer && (
        <>
          <div className='h-20 lg:hidden' aria-hidden='true' />
          <TradeBarShell>
            {token ? (
              <button type='button' className='inline-flex h-12 w-full items-center justify-center rounded-xl bg-fg text-[0.9375rem] font-semibold text-canvas hover:bg-fg-secondary' onClick={() => pickAnswer(selectedTradeMarketId)}>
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
