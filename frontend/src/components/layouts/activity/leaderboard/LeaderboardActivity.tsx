import React from 'react';
import { queryKeys } from '../../../../api/queryKeys';
import { usePagedActivity } from '../../../activity/usePagedActivity';
import { getMarketLabels } from '../../../../utils/labelMapping';
import { formatNumber } from '../../../../utils/format';
import { CoinAmount } from '../../../ui/Market';
import { ActivityState, ActivityTable, Cell, FreshnessNote, OutcomeChip, Pager, UserLink } from '../../../activity/ActivityKit';
import type { ActivityColumn } from '../../../activity/ActivityKit';
import type { LeaderboardRow, MarketLeaderboardResponse } from '../../../../api/types';
import type { LabelSource } from '../../../../utils/labelMapping';

const COLUMNS: ActivityColumn[] = [
  { key: 'rank', label: <span className='sr-only'>Rank</span>, className: 'w-10' },
  { key: 'user', label: 'Trader' },
  { key: 'position', label: 'Holding', className: 'hidden w-[22%] sm:table-cell' },
  { key: 'profit', label: 'Profit', className: 'w-24 text-right' },
  { key: 'value', label: 'Value', className: 'hidden w-24 text-right md:table-cell' },
  { key: 'spent', label: 'Spent', className: 'hidden w-24 text-right md:table-cell' },
];

export const ProfitAmount = ({ value }: { value: number }) => (
  <span className={`font-semibold ${value > 0 ? 'text-yes' : value < 0 ? 'text-no' : 'text-fg-secondary'}`}>
    <CoinAmount value={value} signed />
  </span>
);

const holdingLabel = (entry: { position: string }, labels: { yes: string; no: string }) => {
  if (entry.position === 'YES') return labels.yes;
  if (entry.position === 'NO') return labels.no;
  if (entry.position === 'NEUTRAL') return 'Both';
  return entry.position;
};

const LeaderboardActivity = ({ marketId, market }: { marketId: string | number; market?: LabelSource }) => {
  const { rows: leaderboard, hasNext: hasNextPage, freshness, loading, error: failed, page, setPage } = usePagedActivity<MarketLeaderboardResponse, LeaderboardRow>({
    baseKey: queryKeys.market(marketId).concat('leaderboard'),
    path: `/v0/markets/${marketId}/leaderboard`,
    parse: (data) => ({ rows: Array.isArray(data?.leaderboard) ? data.leaderboard : [], freshness: data?.freshness || null }),
    enabled: Boolean(marketId),
  });
  const error = failed ? 'The leaderboard could not be loaded.' : '';
  const labels = market ? getMarketLabels(market) : { yes: 'YES', no: 'NO' };

  return (
    <ActivityState loading={loading && leaderboard.length === 0} error={error} empty={leaderboard.length === 0} emptyText='No participants yet.'>
      <ActivityTable caption='Traders ranked by profit on this market' columns={COLUMNS}>
        {leaderboard.map((entry) => (
          <tr key={entry.username}>
            <Cell className={`tabular ${entry.rank <= 3 ? 'font-bold text-fg' : 'text-fg-muted'}`}>{entry.rank}</Cell>
            <Cell className='min-w-0'>
              <UserLink username={entry.username} />
              <p className='truncate text-caption text-fg-muted tabular'>
                {formatNumber(entry.yesSharesOwned)} {labels.yes} · {formatNumber(entry.noSharesOwned)} {labels.no}
              </p>
            </Cell>
            <Cell className='hidden sm:table-cell'>
              <OutcomeChip outcome={entry.position} label={holdingLabel(entry, labels)} />
            </Cell>
            <Cell className='text-right'>
              <ProfitAmount value={entry.profit} />
            </Cell>
            <Cell className='hidden text-right text-fg-secondary md:table-cell'>
              <CoinAmount value={entry.currentValue} />
            </Cell>
            <Cell className='hidden text-right text-fg-secondary md:table-cell'>
              <CoinAmount value={entry.totalSpent} />
            </Cell>
          </tr>
        ))}
      </ActivityTable>
      <FreshnessNote freshness={freshness} what='Leaderboard' />
      <Pager page={page} hasNext={hasNextPage} onPage={setPage} label='Leaderboard' />
    </ActivityState>
  );
};

export default LeaderboardActivity;
