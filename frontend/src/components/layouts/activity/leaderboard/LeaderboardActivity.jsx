import React, { useEffect, useState } from 'react';
import { API_URL } from '../../../../config';
import { getMarketLabels } from '../../../../utils/labelMapping';
import { unwrapApiResponse } from '../../../../utils/apiResponse';
import { formatNumber } from '../../../../utils/format';
import { CoinAmount } from '../../../ui/Market';
import { ActivityState, ActivityTable, Cell, FreshnessNote, OutcomeChip, Pager, UserLink } from '../../../activity/ActivityKit';

const PAGE_SIZE = 20;
const COLUMNS = [
  { key: 'rank', label: <span className='sr-only'>Rank</span>, className: 'w-10' },
  { key: 'user', label: 'Trader' },
  { key: 'position', label: 'Holding', className: 'hidden w-[22%] sm:table-cell' },
  { key: 'profit', label: 'Profit', className: 'w-24 text-right' },
  { key: 'value', label: 'Value', className: 'hidden w-24 text-right md:table-cell' },
  { key: 'spent', label: 'Spent', className: 'hidden w-24 text-right md:table-cell' },
];

export const ProfitAmount = ({ value }) => (
  <span className={`font-semibold ${value > 0 ? 'text-yes' : value < 0 ? 'text-no' : 'text-fg-secondary'}`}>
    <CoinAmount value={value} signed />
  </span>
);

const holdingLabel = (entry, labels) => {
  if (entry.position === 'YES') return labels.yes;
  if (entry.position === 'NO') return labels.no;
  if (entry.position === 'NEUTRAL') return 'Both';
  return entry.position;
};

const LeaderboardActivity = ({ marketId, market, refreshTrigger }) => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [freshness, setFreshness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const labels = market ? getMarketLabels(market) : { yes: 'YES', no: 'NO' };

  useEffect(() => {
    setPage(0);
  }, [marketId, refreshTrigger]);

  useEffect(() => {
    if (!marketId) return undefined;
    let ignore = false;
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/v0/markets/${marketId}/leaderboard?limit=${PAGE_SIZE + 1}&offset=${page * PAGE_SIZE}`);
        if (!response.ok) throw new Error(response.statusText);
        const data = unwrapApiResponse(await response.json());
        const rows = Array.isArray(data?.leaderboard) ? data.leaderboard : [];
        if (ignore) return;
        setLeaderboard(rows.slice(0, PAGE_SIZE));
        setHasNextPage(rows.length > PAGE_SIZE);
        setFreshness(data?.freshness || null);
        setError('');
      } catch {
        if (ignore) return;
        setError('The leaderboard could not be loaded.');
        setHasNextPage(false);
        setFreshness(null);
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    fetchLeaderboard();
    return () => {
      ignore = true;
    };
  }, [marketId, page, refreshTrigger]);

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
