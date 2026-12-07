import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { Avatar, CoinAmount } from '../../components/ui/Market';
import { ActivityTable, Cell, Pager, UserLink } from '../../components/activity/ActivityKit';
import { ProfitAmount } from '../../components/layouts/activity/leaderboard/LeaderboardActivity';
import { ComputePrompt, ReportingNotice, SectionHeader } from './StatsKit';
import type { GlobalLeaderboardEntry } from '../../api/types';

const RANK_TONE: Record<number, string> = { 1: 'bg-warning/20 text-warning', 2: 'bg-surface-3 text-fg', 3: 'bg-no/15 text-no' };

const LEADER_COLUMNS = [
  { key: 'rank', label: <span className='sr-only'>Rank</span>, className: 'w-11' },
  { key: 'user', label: 'Trader' },
  { key: 'profit', label: 'Profit', className: 'w-24 text-right sm:w-28' },
  { key: 'value', label: 'Value', className: 'hidden w-28 text-right md:table-cell' },
  { key: 'spent', label: 'Spent', className: 'hidden w-28 text-right md:table-cell' },
  { key: 'active', label: 'Active', className: 'hidden w-20 text-right lg:table-cell' },
  { key: 'resolved', label: 'Resolved', className: 'hidden w-20 text-right lg:table-cell' },
];

interface GlobalLeaderboardPanelProps {
  globalLeaderboard: GlobalLeaderboardEntry[] | null;
  leaderboardPage: number;
  canPageLeaderboardForward: boolean;
  leaderboardLoading: boolean;
  leaderboardError: string | null;
  leaderboardLoginRequired: boolean;
  leaderboardFreshnessLabel: string;
  fetchGlobalLeaderboard: (page?: number) => void;
}

export const GlobalLeaderboardPanel = ({
  globalLeaderboard,
  leaderboardPage,
  canPageLeaderboardForward,
  leaderboardLoading,
  leaderboardError,
  leaderboardLoginRequired,
  leaderboardFreshnessLabel,
  fetchGlobalLeaderboard,
}: GlobalLeaderboardPanelProps) => (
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
