import React from 'react';
import { queryKeys } from '../../../../api/queryKeys';
import { usePagedActivity } from '../../../activity/usePagedActivity';
import { getMarketLabels } from '../../../../utils/labelMapping';
import { formatDateTime, formatProbability, formatRelative } from '../../../../utils/format';
import { CoinAmount } from '../../../ui/Market';
import { ActivityState, ActivityTable, Cell, OutcomeChip, Pager, UserLink } from '../../../activity/ActivityKit';
import type { ActivityColumn } from '../../../activity/ActivityKit';
import type { MarketBet } from '../../../../api/types';
import type { LabelSource } from '../../../../utils/labelMapping';

const COLUMNS: ActivityColumn[] = [
  { key: 'user', label: 'Trader', className: 'w-[38%] sm:w-auto' },
  { key: 'outcome', label: 'Outcome', className: 'w-[26%] sm:w-[22%]' },
  { key: 'amount', label: 'Amount', className: 'w-[18%] text-right sm:w-[14%]' },
  { key: 'after', label: 'Chance after', className: 'hidden w-[16%] text-right sm:table-cell' },
  { key: 'time', label: 'When', className: 'w-[18%] text-right sm:w-[14%]' },
];

const newestFirst = (rows: MarketBet[]) => [...rows].sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());

const BetsActivityLayout = ({ marketId, market }: { marketId: string | number; market?: LabelSource }) => {
  const { rows: bets, hasNext: hasNextPage, loading, error: failed, page, setPage } = usePagedActivity<MarketBet[], MarketBet>({
    baseKey: queryKeys.market(marketId).concat('bets'),
    path: `/v0/markets/bets/${marketId}`,
    parse: (data) => ({ rows: Array.isArray(data) ? data : [] }),
    shape: newestFirst,
    enabled: Boolean(marketId),
  });
  const error = failed ? 'Trades could not be loaded.' : '';
  const labels = market ? getMarketLabels(market) : { yes: 'YES', no: 'NO' };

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
