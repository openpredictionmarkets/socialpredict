import { useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../helpers/AuthContent';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import SiteTabs from '../../components/tabs/SiteTabs';
import { InlineAlert } from '../../components/trade/TradeFields';
import { fetchReporting, freshnessTimeLabel } from './reporting';
import { GlobalLeaderboardPanel } from './GlobalLeaderboardPanel';
import { SetupConfigPanel } from './SetupConfigPanel';
import { SystemMetricsPanel } from './SystemMetricsPanel';
import type {
  Freshness,
  GlobalLeaderboard,
  GlobalLeaderboardEntry,
  Stats as StatsResponse,
  SystemMetrics,
} from '../../api/types';
import type { ReportingError } from './reporting';

const LEADERBOARD_PAGE_SIZE = 20;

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

  if (loading) {
    return <LoadingSpinner label='Loading stats' />;
  }

  if (error) {
    return <InlineAlert>Could not load stats. {error}</InlineAlert>;
  }

  const setupConfigContent = (
    <SetupConfigPanel
      setupConfiguration={statsData?.setupConfiguration}
      setupExplanations={statsData?.setupExplanations}
    />
  );

  const systemMetricsContent = (
    <SystemMetricsPanel
      systemMetrics={systemMetrics}
      metricsLoading={metricsLoading}
      metricsError={metricsError}
      metricsLoginRequired={metricsLoginRequired}
      metricsFreshnessLabel={metricsFreshnessLabel}
      showFormulas={showFormulas}
      toggleFormula={toggleFormula}
      fetchSystemMetrics={fetchSystemMetrics}
    />
  );

  const globalLeaderboardContent = (
    <GlobalLeaderboardPanel
      globalLeaderboard={globalLeaderboard}
      leaderboardPage={leaderboardPage}
      canPageLeaderboardForward={canPageLeaderboardForward}
      leaderboardLoading={leaderboardLoading}
      leaderboardError={leaderboardError}
      leaderboardLoginRequired={leaderboardLoginRequired}
      leaderboardFreshnessLabel={leaderboardFreshnessLabel}
      fetchGlobalLeaderboard={fetchGlobalLeaderboard}
    />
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
