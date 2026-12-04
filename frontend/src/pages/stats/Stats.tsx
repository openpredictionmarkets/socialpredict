import React, { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { API_URL } from '../../config';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../helpers/AuthContent';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import SiteTabs from '../../components/tabs/SiteTabs';
import { unwrapApiResponse } from '../../utils/apiResponse';
import Icon from '../../components/ui/Icon';
import { Avatar, CHIP_CLASS, CoinAmount } from '../../components/ui/Market';
import { InlineAlert } from '../../components/trade/TradeFields';
import { ActivityTable, Cell, Pager, UserLink } from '../../components/activity/ActivityKit';
import { ProfitAmount } from '../../components/layouts/activity/leaderboard/LeaderboardActivity';
import LoginModalButton from '../../components/modals/login/LoginModalClick';
import type { ReactNode } from 'react';
import type { ApiError, Freshness, GlobalLeaderboard, GlobalLeaderboardEntry, Stats as StatsResponse, SystemMetrics } from '../../api/types';

// Reporting fetches mark a missing login so the page can offer one instead of an error.
type ReportingError = ApiError & { loginRequired?: boolean };

interface MetricCardProps {
  title: ReactNode;
  value: ReactNode;
  formula?: string;
  explanation?: ReactNode;
  onToggleFormula?: () => void;
  showFormula?: boolean;
  colorClass?: string;
  isTotal?: boolean;
  isStatus?: boolean;
  coins?: boolean;
}

const LOGIN_REQUIRED_REASON = 'INVALID_TOKEN';
const LEADERBOARD_PAGE_SIZE = 20;
const RANK_TONE: Record<number, string> = { 1: 'bg-warning/20 text-warning', 2: 'bg-surface-3 text-fg', 3: 'bg-no/15 text-no' };
const loginRequiredError = (message: string) => {
  const error: ReportingError = new Error(message);
  error.loginRequired = true;
  return error;
};


const readReportingError = async (response: Response, loginMessage: string, fallbackMessage: string) => {
  let payload: { message?: string; reason?: string } = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (response.status === 401 && payload?.reason === LOGIN_REQUIRED_REASON) {
    throw loginRequiredError(loginMessage);
  }

  const error: ReportingError = new Error(payload?.message || payload?.reason || `${fallbackMessage}: ${response.status}`);
  error.status = response.status;
  error.reason = payload?.reason;
  throw error;
};

const fetchReporting = async <T,>(path: string, token: string | null | undefined, signal: AbortSignal, loginMessage: string, fallbackMessage: string): Promise<T> => {
  const response = await fetch(`${API_URL}${path}`, {
    signal,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!response.ok) await readReportingError(response, loginMessage, fallbackMessage);
  // Typed by the caller, as getJson is.
  return unwrapApiResponse(await response.json()) as T;
};

const freshnessTimeLabel = (freshness: Freshness | null | undefined) => {
  if (!freshness?.generatedAt) return '';
  const generatedAt = new Date(freshness.generatedAt);
  if (Number.isNaN(generatedAt.getTime())) return '';
  return generatedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
};

const ReportingNotice = ({ message, loginRequired, errorLabel }: { message: string; loginRequired: boolean; errorLabel: string }) =>
  loginRequired ? (
    <div className='panel panel-pad flex flex-col items-center gap-3 py-8 text-center'>
      <Icon name='lock' size={22} className='text-fg-muted' />
      <p className='text-body-sm text-fg-secondary'>{message}</p>
      <LoginModalButton className='btn btn-secondary btn-sm'>Log in</LoginModalButton>
    </div>
  ) : (
    <InlineAlert>
      {errorLabel}: {message}
    </InlineAlert>
  );

const MetricCard = ({ title, value, formula, explanation, onToggleFormula, showFormula, colorClass = 'text-fg', isTotal = false, isStatus = false, coins = true }: MetricCardProps) => {
  const display = isStatus || typeof value !== 'number' ? value : coins ? <CoinAmount value={value} /> : value.toLocaleString();
  return (
    <div className={`rounded-2xl border border-border-subtle bg-surface-1 p-5 ${isTotal ? 'sm:col-span-full' : ''}`}>
      <p className='text-body-sm text-fg-secondary'>{title}</p>
      <p className={`mt-1 font-bold tabular ${isTotal ? 'text-h1' : 'text-h2'} ${colorClass}`}>{display}</p>
      {explanation && <p className='mt-1 text-caption text-fg-muted'>{explanation}</p>}
      {formula && (
        <button type='button' onClick={onToggleFormula} aria-expanded={Boolean(showFormula)} className='link mt-2 inline-flex items-center gap-1 text-caption'>
          <Icon name='chevronDown' size={14} className={`transition-transform ${showFormula ? 'rotate-180' : ''}`} />
          {showFormula ? 'Hide formula' : 'Show formula'}
        </button>
      )}
      {formula && showFormula && <p className='mt-2 rounded-sm bg-surface-2 px-2 py-1.5 font-mono text-caption text-fg-secondary wrap-anywhere'>{formula}</p>}
    </div>
  );
};

const MetricGroup = ({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode }) => (
  <section className='space-y-3'>
    <div>
      <h3 className='section-title'>{title}</h3>
      {subtitle && <p className='text-caption text-fg-muted'>{subtitle}</p>}
    </div>
    <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>{children}</div>
  </section>
);

const SectionHeader = ({ title, beta, action, children }: { title: ReactNode; beta?: boolean; action?: ReactNode; children?: ReactNode }) => (
  <div className='space-y-3'>
    <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
      <div className='space-y-1'>
        <h2 className='flex flex-wrap items-center gap-2 text-[1.375rem] font-bold tracking-[-0.02em] text-fg'>
          {title}
          {beta && <span className={CHIP_CLASS.warning}>Beta</span>}
        </h2>
        {children && <p className='max-w-prose text-body-sm text-fg-secondary'>{children}</p>}
      </div>
      {action}
    </div>
  </div>
);

const ComputePrompt = ({ children }: { children?: ReactNode }) => <p className='panel panel-pad py-10 text-center text-body-sm text-fg-muted'>{children}</p>;

const Stats = () => {
  const { token, username } = useAuth();
  const queryClient = useQueryClient();
  const [showFormulas, setShowFormulas] = useState<Record<string, boolean>>({});

  const summary = useQuery({
    queryKey: [...queryKeys.stats(), 'summary'],
    queryFn: ({ signal }) => getJson<StatsResponse>('/v0/stats', { signal, fallbackMessage: 'Failed to fetch stats' }),
    staleTime: 5 * 60_000,
  });
  const statsData = summary.data;
  const loading = summary.isPending;
  const error = summary.error?.message ?? null;

  // System metrics are expensive, so they only run when asked: the query stays disabled and the button refetches it.
  const metrics = useQuery<SystemMetrics, ReportingError>({
    queryKey: [...queryKeys.stats(), 'metrics', username],
    queryFn: ({ signal }) =>
      fetchReporting<SystemMetrics>('/v0/system/metrics', token, signal, 'Log in to see system stats', 'Failed to fetch system metrics'),
    enabled: false,
    refetchOnReconnect: false,
  });
  const systemMetrics = metrics.data ? { ...metrics.data, freshness: undefined } : null;
  const metricsFreshness = metrics.data?.freshness || null;
  const metricsLoading = metrics.isFetching;
  const metricsError = metrics.error?.message ?? null;
  const metricsLoginRequired = Boolean(metrics.error?.loginRequired);
  const fetchSystemMetrics = () => metrics.refetch();

  // The leaderboard is also computed on request; once asked for, paging fetches each page.
  const [leaderboardRequested, setLeaderboardRequested] = useState(false);
  const [leaderboardPage, setLeaderboardPage] = useState(0);
  const leaderboardKey = [...queryKeys.stats(), 'leaderboard', username];
  const leaderboard = useQuery<{ rows: GlobalLeaderboardEntry[]; hasNext: boolean; freshness: Freshness | null }, ReportingError>({
    queryKey: [...leaderboardKey, leaderboardPage],
    queryFn: async ({ signal }) => {
      const offset = leaderboardPage * LEADERBOARD_PAGE_SIZE;
      // The backend sends { entries, freshness }; the bare-array branch is a fallback it never takes.
      const result = await fetchReporting<GlobalLeaderboard | GlobalLeaderboardEntry[]>(
        `/v0/global/leaderboard?limit=${LEADERBOARD_PAGE_SIZE + 1}&offset=${offset}`,
        token,
        signal,
        'Log in to see leaderboard',
        'Failed to fetch global leaderboard'
      );
      const rows = Array.isArray(result) ? result : Array.isArray(result?.entries) ? result.entries : [];
      return { rows: rows.slice(0, LEADERBOARD_PAGE_SIZE), hasNext: rows.length > LEADERBOARD_PAGE_SIZE, freshness: Array.isArray(result) ? null : result?.freshness || null };
    },
    enabled: leaderboardRequested,
    refetchOnReconnect: false,
    placeholderData: keepPreviousData,
  });
  const globalLeaderboard = leaderboard.data?.rows ?? null;
  const leaderboardFreshness = leaderboard.data?.freshness ?? null;
  const leaderboardHasNextPage = Boolean(leaderboard.data?.hasNext) && !leaderboard.isError;
  const leaderboardLoading = leaderboard.isFetching;
  const leaderboardError = leaderboard.error?.message ?? null;
  const leaderboardLoginRequired = Boolean(leaderboard.error?.loginRequired);
  const fetchGlobalLeaderboard = (page = 0) => {
    if (!leaderboardRequested) {
      setLeaderboardRequested(true);
    } else if (page === 0) {
      // Recalculate: every cached page is out of date. Refetch in place, or mark stale so the jump to page 0 fetches.
      if (leaderboardPage === 0) leaderboard.refetch();
      else queryClient.invalidateQueries({ queryKey: leaderboardKey, refetchType: 'none' });
    }
    setLeaderboardPage(page);
  };

  const canPageLeaderboardForward = leaderboardHasNextPage;
  const metricsFreshnessLabel = freshnessTimeLabel(metricsFreshness);
  const leaderboardFreshnessLabel = freshnessTimeLabel(leaderboardFreshness);

  const toggleFormula = (key: string) => {
    setShowFormulas(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const setupConfigExplanations: Record<string, string> = {
    initialMarketProbability: 'Default probability percentage for new markets when first created',
    initialMarketSubsidization: 'Initial funding provided to new markets to bootstrap liquidity',
    initialMarketYes: 'Starting number of YES shares available in new markets',
    initialMarketNo: 'Starting number of NO shares available in new markets',
    createMarketCost: 'Cost in points for users to create a new prediction market',
    traderBonus: 'Bonus points awarded to users for participating in trading',
    initialAccountBalance: 'Starting balance given to new user accounts',
    maximumDebtAllowed: 'Maximum negative balance users can reach before restrictions',
    minimumBet: 'Smallest bet amount allowed on any market',
    maxDustPerSale: 'Maximum dust (small remainder) allowed when selling positions',
    initialBetFee: 'Fee charged when placing the first bet on a market',
    buySharesFee: 'Fee charged when purchasing shares in a market',
    sellSharesFee: 'Fee charged when selling shares back to the market'
  };

  if (loading) {
    return <LoadingSpinner label='Loading stats' />;
  }

  if (error) {
    return <InlineAlert>Could not load stats. {error}</InlineAlert>;
  }

  const setupConfigContent = (
    <div className='space-y-4'>
      <SectionHeader title='Setup configuration'>Platform rules every market and account starts from.</SectionHeader>
      <dl className='divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-1'>
        {statsData?.setupConfiguration &&
          Object.entries(statsData.setupConfiguration).map(([key, value]) => (
            <div key={key} className='grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-4 py-3'>
              <dt className='min-w-0'>
                <span className='block font-mono text-body-sm text-fg wrap-anywhere'>{key}</span>
                <span className='block text-caption text-fg-muted'>{setupConfigExplanations[key] || 'Configuration parameter for platform behavior'}</span>
              </dt>
              <dd className='text-right text-body-sm font-semibold text-fg tabular'>{typeof value === 'number' ? value.toLocaleString() : String(value)}</dd>
            </div>
          ))}
      </dl>
    </div>
  );

  const m = systemMetrics;
  // Read only inside the `m &&` block below, where it is set.
  const surplus = m?.verification.surplus.value;
  const systemMetricsContent = (
    <div className='space-y-6'>
      <SectionHeader
        title='System financial metrics'
        beta
        action={
          <button type='button' onClick={fetchSystemMetrics} disabled={metricsLoading} className='btn btn-primary shrink-0'>
            {metricsLoading ? 'Calculating…' : systemMetrics ? 'Recalculate' : 'Calculate metrics'}
          </button>
        }
      >
        Balance calculations may not line up perfectly yet while the accounting logic is refined.
      </SectionHeader>

      {metricsLoading && <LoadingSpinner label='Computing system metrics' />}
      {metricsError && <ReportingNotice message={metricsError} loginRequired={metricsLoginRequired} errorLabel='Could not load metrics' />}
      {!systemMetrics && !metricsLoading && !metricsError && (
        <ComputePrompt>Analyses every user, market and transaction. Choose Calculate metrics to run it.</ComputePrompt>
      )}

      {m && !metricsLoading && (
        <div className='space-y-8'>
          <MetricGroup title='Money created' subtitle='Total system capacity'>
            <MetricCard title='User debt capacity' value={m.moneyCreated.userDebtCapacity.value} formula={m.moneyCreated.userDebtCapacity.formula} explanation={m.moneyCreated.userDebtCapacity.explanation} onToggleFormula={() => toggleFormula('userDebtCapacity')} showFormula={showFormulas.userDebtCapacity} />
            <MetricCard title='Number of users' value={m.moneyCreated.numUsers.value} explanation={m.moneyCreated.numUsers.explanation} coins={false} />
          </MetricGroup>
          <MetricGroup title='Money utilized' subtitle='Where the money went'>
            <MetricCard title='Unused debt capacity' value={m.moneyUtilized.unusedDebt.value} formula={m.moneyUtilized.unusedDebt.formula} explanation={m.moneyUtilized.unusedDebt.explanation} onToggleFormula={() => toggleFormula('unusedDebt')} showFormula={showFormulas.unusedDebt} />
            <MetricCard title='Active bet volume' value={m.moneyUtilized.activeBetVolume.value} formula={m.moneyUtilized.activeBetVolume.formula} explanation={m.moneyUtilized.activeBetVolume.explanation} onToggleFormula={() => toggleFormula('activeBetVolume')} showFormula={showFormulas.activeBetVolume} />
            <MetricCard title='Market creation fees' value={m.moneyUtilized.marketCreationFees.value} formula={m.moneyUtilized.marketCreationFees.formula} explanation={m.moneyUtilized.marketCreationFees.explanation} onToggleFormula={() => toggleFormula('marketCreationFees')} showFormula={showFormulas.marketCreationFees} />
            <MetricCard title='Participation fees' value={m.moneyUtilized.participationFees.value} formula={m.moneyUtilized.participationFees.formula} explanation={m.moneyUtilized.participationFees.explanation} onToggleFormula={() => toggleFormula('participationFees')} showFormula={showFormulas.participationFees} />
            <MetricCard title='Bonuses paid' value={m.moneyUtilized.bonusesPaid.value} explanation={m.moneyUtilized.bonusesPaid.explanation} />
            <MetricCard title='Total utilized' value={m.moneyUtilized.totalUtilized.value} formula={m.moneyUtilized.totalUtilized.formula} explanation={m.moneyUtilized.totalUtilized.explanation} onToggleFormula={() => toggleFormula('totalUtilized')} showFormula={showFormulas.totalUtilized} isTotal />
          </MetricGroup>
          <MetricGroup title='Accounting check' subtitle='Does everything balance?'>
            <MetricCard title='System balanced' value={m.verification.balanced.value === true ? 'Yes' : 'No'} explanation={m.verification.balanced.explanation} colorClass={m.verification.balanced.value === true ? 'text-yes' : 'text-no'} isStatus />
            <MetricCard title='Surplus or deficit' value={surplus} formula={m.verification.surplus.formula} explanation={m.verification.surplus.explanation} onToggleFormula={() => toggleFormula('surplus')} showFormula={showFormulas.surplus} colorClass={surplus === 0 ? 'text-yes' : surplus! > 0 ? 'text-warning' : 'text-no'} />
          </MetricGroup>
          {metricsFreshnessLabel && <p className='text-caption text-fg-muted'>Generated at {metricsFreshnessLabel}. Trade confirmations are authoritative.</p>}
        </div>
      )}
    </div>
  );

  const LEADER_COLUMNS = [
    { key: 'rank', label: <span className='sr-only'>Rank</span>, className: 'w-11' },
    { key: 'user', label: 'Trader' },
    { key: 'profit', label: 'Profit', className: 'w-24 text-right sm:w-28' },
    { key: 'value', label: 'Value', className: 'hidden w-28 text-right md:table-cell' },
    { key: 'spent', label: 'Spent', className: 'hidden w-28 text-right md:table-cell' },
    { key: 'active', label: 'Active', className: 'hidden w-20 text-right lg:table-cell' },
    { key: 'resolved', label: 'Resolved', className: 'hidden w-20 text-right lg:table-cell' },
  ];

  const globalLeaderboardContent = (
    <div className='space-y-6'>
      <SectionHeader
        title='Global leaderboard'
        beta
        action={
          <button type='button' onClick={() => fetchGlobalLeaderboard(0)} disabled={leaderboardLoading} className='btn btn-primary shrink-0'>
            {leaderboardLoading ? 'Calculating…' : globalLeaderboard ? 'Recalculate' : 'Calculate leaderboard'}
          </button>
        }
      >
        Ranks traders by total profit (position value minus amount spent) across resolved and active markets.
      </SectionHeader>

      {leaderboardLoading && !globalLeaderboard && <LoadingSpinner label='Computing leaderboard' />}
      {leaderboardError && <ReportingNotice message={leaderboardError} loginRequired={leaderboardLoginRequired} errorLabel='Could not load the leaderboard' />}
      {!globalLeaderboard && !leaderboardLoading && !leaderboardError && (
        <ComputePrompt>Analyses every position across all markets. Choose Calculate leaderboard to run it.</ComputePrompt>
      )}

      {globalLeaderboard && globalLeaderboard.length > 0 && (
        <div aria-busy={leaderboardLoading}>
          <div className='rounded-2xl border border-border-subtle bg-surface-1 px-5 pb-1 pt-2'>
          <ActivityTable caption='Traders ranked by total profit' columns={LEADER_COLUMNS}>
            {globalLeaderboard.map((user) => (
              <tr key={user.username}>
                <Cell>
                  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-caption font-bold tabular ${RANK_TONE[user.rank] || 'text-fg-muted'}`}>{user.rank}</span>
                </Cell>
                <Cell className='min-w-0'>
                  <span className='flex min-w-0 items-center gap-2.5'>
                    <Avatar name={user.username} size={28} />
                    <UserLink username={user.username} className='min-w-0' />
                  </span>
                </Cell>
                <Cell className='text-right'>
                  <ProfitAmount value={user.totalProfit} />
                </Cell>
                <Cell className='hidden text-right text-fg-secondary md:table-cell'>
                  <CoinAmount value={user.totalCurrentValue} />
                </Cell>
                <Cell className='hidden text-right text-fg-secondary md:table-cell'>
                  <CoinAmount value={user.totalSpent} />
                </Cell>
                <Cell className='hidden text-right tabular text-fg-secondary lg:table-cell'>{user.activeMarkets}</Cell>
                <Cell className='hidden text-right tabular text-fg-secondary lg:table-cell'>{user.resolvedMarkets}</Cell>
              </tr>
            ))}
          </ActivityTable>
          </div>
          <Pager page={leaderboardPage} hasNext={canPageLeaderboardForward} onPage={(next) => fetchGlobalLeaderboard(Math.max(0, next))} label='Leaderboard' />
          {leaderboardFreshnessLabel && <p className='pt-3 text-caption text-fg-muted'>Generated at {leaderboardFreshnessLabel}. Trade confirmations are authoritative.</p>}
        </div>
      )}

      {globalLeaderboard && globalLeaderboard.length === 0 && <ComputePrompt>No traders yet.</ComputePrompt>}
    </div>
  );

  const tabs = [
    { label: 'Leaderboard', content: globalLeaderboardContent },
    { label: 'System metrics', content: systemMetricsContent },
    { label: 'Setup', content: setupConfigContent },
  ];

  return (
    <div className='min-w-0 space-y-6'>
      <header className='space-y-1'>
        <h1 className='page-title'>Stats</h1>
        <p className='text-body text-fg-secondary'>Leaderboard, system finances and platform settings.</p>
      </header>
      <SiteTabs tabs={tabs} defaultTab='Leaderboard' label='Stats sections' />
    </div>
  );
};

export default Stats;
