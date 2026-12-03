import React, { useEffect, useState } from 'react';
import { API_URL } from '../../../../config';
import { unwrapApiResponse } from '../../../../utils/apiResponse';
import { getMarketLabels } from '../../../../utils/labelMapping';
import { formatDateTime, formatProbability, formatRelative } from '../../../../utils/format';
import { CoinAmount } from '../../../ui/Market';
import { ActivityState, ActivityTable, Cell, OutcomeChip, Pager, UserLink } from '../../../activity/ActivityKit';

const PAGE_SIZE = 20;
const COLUMNS = [
  { key: 'user', label: 'Trader', className: 'w-[38%] sm:w-auto' },
  { key: 'outcome', label: 'Outcome', className: 'w-[26%] sm:w-[22%]' },
  { key: 'amount', label: 'Amount', className: 'w-[18%] text-right sm:w-[14%]' },
  { key: 'after', label: 'Chance after', className: 'hidden w-[16%] text-right sm:table-cell' },
  { key: 'time', label: 'When', className: 'w-[18%] text-right sm:w-[14%]' },
];

const BetsActivityLayout = ({ marketId, market, refreshTrigger }) => {
  const [bets, setBets] = useState([]);
  const [page, setPage] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const labels = market ? getMarketLabels(market) : { yes: 'YES', no: 'NO' };

  useEffect(() => {
    setPage(0);
  }, [marketId, refreshTrigger]);

  useEffect(() => {
    let ignore = false;
    const fetchBets = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/v0/markets/bets/${marketId}?limit=${PAGE_SIZE + 1}&offset=${page * PAGE_SIZE}`);
        if (!response.ok) throw new Error(response.statusText);
        const data = unwrapApiResponse(await response.json());
        const rows = Array.isArray(data) ? data : [];
        if (ignore) return;
        setBets(rows.slice(0, PAGE_SIZE).sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt)));
        setHasNextPage(rows.length > PAGE_SIZE);
        setError('');
      } catch {
        if (ignore) return;
        setBets([]);
        setHasNextPage(false);
        setError('Trades could not be loaded.');
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    fetchBets();
    return () => {
      ignore = true;
    };
  }, [marketId, refreshTrigger, page]);

  return (
    <ActivityState loading={loading && bets.length === 0} error={error} empty={bets.length === 0} emptyText='No trades yet.'>
      <ActivityTable caption='Trades on this market, newest first' columns={COLUMNS}>
        {bets.map((bet, index) => (
          <tr key={`${bet.placedAt}-${bet.username}-${index}`}>
            <Cell className='min-w-0'>
              <UserLink username={bet.username} />
            </Cell>
            <Cell>
              <OutcomeChip outcome={bet.outcome} label={bet.outcome === 'NO' ? labels.no : bet.outcome === 'YES' ? labels.yes : bet.outcome} />
            </Cell>
            <Cell className='text-right'>
              <CoinAmount value={bet.amount} signed={bet.amount < 0} />
            </Cell>
            <Cell className='hidden text-right tabular text-fg-secondary sm:table-cell'>{formatProbability(bet.probability)}</Cell>
            <Cell className='text-right text-fg-muted'>
              <time dateTime={bet.placedAt} title={formatDateTime(bet.placedAt)} className='tabular'>
                {formatRelative(bet.placedAt)}
              </time>
            </Cell>
          </tr>
        ))}
      </ActivityTable>
      <Pager page={page} hasNext={hasNextPage} onPage={setPage} label='Trades' />
    </ActivityState>
  );
};

export default BetsActivityLayout;
