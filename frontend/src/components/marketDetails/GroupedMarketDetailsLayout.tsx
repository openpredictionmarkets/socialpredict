import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import LoadingSpinner from '../loaders/LoadingSpinner';
import { answerProbability } from '../charts/GroupedMarketChart';
import { stewardUsernameFor } from '../markets/StewardTag';
import { creatorEmoji as emojiFor } from '../markets/MarketList';
import Dialog from '../ui/Dialog';
import { toast } from '../ui/Toast';
import { InlineAlert } from '../trade/TradeFields';
import GroupedAnswers from '../marketGroups/GroupedAnswers';
import GroupedActivityTabs from '../marketGroups/GroupedActivity';
import GroupedResolveDialog from '../marketGroups/GroupedResolveDialog';
import { LoginToTrade, TradeBarShell } from './MarketTradeBar';
import {
  ClosedTicket,
  DetailHeader,
  RelatedMarkets,
  TicketCard,
  useRelated,
  useTradeIntent,
} from './DetailKit';
import { topicForMarket } from '../markets/topics';
import useMediaQuery from '../../hooks/useMediaQuery';
import { openLogin } from '../modals/login/LoginModal';
import { resolveMarketGroup } from '../modals/resolution/ResolveUtils';
import { getJson } from '../../api/queryFetch';
import { invalidateAfterResolve, queryKeys } from '../../api/queryKeys';
import useFrontendConfig from '../../hooks/useFrontendConfig';
import {
  EMPTY_ANSWERS,
  answerLabelFor,
  isOpenForTrading,
  selectGroup,
  toNumber,
} from './grouped/groupAnswers';
import { GroupedResolutionAlert } from './grouped/GroupedResolutionAlert';
import { GroupedTradePanel } from './grouped/GroupedTradePanel';
import { GroupedAboutPanel } from './grouped/GroupedAboutPanel';
import { GroupedChancePanel } from './grouped/GroupedChancePanel';
import { GroupedStewardPanel } from './grouped/GroupedStewardPanel';
import { useGroupAnswerStats } from './grouped/useGroupAnswerStats';
import type { ComponentProps } from 'react';
import type { Creator, MarketGroup } from '../../api/types';
import type { AnswerResolution, GroupResolveMode } from '../marketGroups/GroupedResolveDialog';
import type { NormalizedCreator, NormalizedMarket, NormalizedMarketGroupLink } from '../../hooks/useMarketDetails';
import type { GroupDetailsBody, Side } from './grouped/groupAnswers';

type DetailStatus = ComponentProps<typeof ClosedTicket>['status'];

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
  const closeDate = fallbackMarket?.resolutionDateTime || group?.resolutionDateTime;
  const sortedAnswers = answers;
  const { tags, aggregate, descriptionAmendments, resolutionSummary, seriesIndexById, chartSeries } = useGroupAnswerStats(sortedAnswers, group.createdAt);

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

          <GroupedChancePanel series={chartSeries} title={title} height={wide ? 300 : 200} />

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
            <GroupedStewardPanel
              isSteward={isSteward}
              groupId={groupId}
              token={token}
              autoApproveAnswerAdditions={group.autoApproveAnswerAdditions}
              answers={sortedAnswers}
              addAnswerCost={addAnswerCost}
              canResolve={Boolean(canResolveGroup)}
              canManageAnswerAdditions={Boolean(canManageAnswerAdditions)}
              canProposeAnswerAddition={Boolean(canProposeAnswerAddition)}
              canProposeDescriptionAmendment={Boolean(canProposeDescriptionAmendment)}
              onResolve={() => setShowResolveModal(true)}
              onChanged={refreshGroup}
            />
          )}

          <GroupedAboutPanel
            description={group.description || ''}
            amendments={descriptionAmendments}
            createdAt={group.createdAt}
            closeDate={closeDate}
            closed={anyResolved || !isFutureClose}
            answerCount={sortedAnswers.length}
            volume={aggregate.volume}
            dust={aggregate.dust}
          />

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
