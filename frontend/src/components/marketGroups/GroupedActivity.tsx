import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Tabs from '../ui/Tabs';
import { CoinAmount } from '../ui/Market';
import { ActivityState, ActivityTable, Cell, FreshnessNote, OutcomeChip, Pager, UserLink } from '../activity/ActivityKit';
import { ProfitAmount } from '../layouts/activity/leaderboard/LeaderboardActivity';
import LoginModalButton from '../modals/login/LoginModalClick';
import { queryKeys } from '../../api/queryKeys';
import { usePagedActivity } from '../activity/usePagedActivity';
import { formatDateTime, formatNumber, formatProbability, formatRelative } from '../../utils/format';
import type { Freshness, MarketGroupBet, MarketGroupLeaderboardRow, MarketGroupPosition } from '../../api/types';

type Id = string | number;

interface GroupedRows {
  bets: MarketGroupBet;
  positions: MarketGroupPosition;
  leaderboard: MarketGroupLeaderboardRow;
}

// Each grouped endpoint lists its rows under its own name.
type GroupedPayload<R extends keyof GroupedRows> = Record<R, GroupedRows[R][]> & { total: number; freshness?: Freshness };

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// Paged fetch of one grouped activity endpoint, under the group's key so a trade on any answer refreshes it.
const useGroupedPage = <R extends keyof GroupedRows>(groupId: Id, resource: R, token: string | null | undefined = '', requiresAuth = false) => {
  const state = usePagedActivity<GroupedPayload<R>, GroupedRows[R]>({
    baseKey: queryKeys.group(groupId).concat(resource),
    path: `/v0/market-groups/${groupId}/${resource}`,
    token,
    parse: (payload) => ({ rows: Array.isArray(payload?.[resource]) ? payload[resource] : [], total: payload?.total, freshness: payload?.freshness || null }),
    enabled: Boolean(groupId) && (!requiresAuth || Boolean(token)),
  });
  const error = state.error ? state.error.message || `Failed to load grouped ${resource}.` : '';
  return { ...state, error };
};

const AnswerLink = ({ marketId, label }: { marketId: number; label: string }) => (
  <Link to={`/markets/${marketId}`} className='block truncate rounded-sm text-fg-secondary underline-offset-2 hover:text-fg hover:underline'>
    {label}
  </Link>
);

const BET_COLUMNS = [
  { key: 'user', label: 'Trader', className: 'w-[30%] sm:w-auto' },
  { key: 'answer', label: 'Answer', className: 'w-[28%] sm:w-[22%]' },
  { key: 'outcome', label: 'Side', className: 'hidden w-[12%] sm:table-cell' },
  { key: 'amount', label: 'Amount', className: 'w-[20%] text-right sm:w-[13%]' },
  { key: 'after', label: 'Chance after', className: 'hidden w-[14%] text-right md:table-cell' },
  { key: 'time', label: 'When', className: 'w-[22%] text-right sm:w-[13%]' },
];

const GroupedBets = ({ groupId }: { groupId: Id }) => {
  const { rows, hasNext, freshness, error, loading, page, setPage } = useGroupedPage(groupId, 'bets');
  return (
    <ActivityState loading={loading && rows.length === 0} error={error} empty={rows.length === 0} emptyText='No trades yet.'>
      <ActivityTable caption='Trades across every answer, newest first' columns={BET_COLUMNS}>
        {rows.map((bet, index) => (
          <tr key={`${bet.answerMarketId}-${bet.placedAt}-${index}`}>
            <Cell className='min-w-0'>
              <UserLink username={bet.username} />
            </Cell>
            <Cell className='min-w-0'>
              <AnswerLink marketId={bet.answerMarketId} label={bet.answerLabel} />
              <span className={`text-caption font-semibold sm:hidden ${bet.outcome === 'NO' ? 'text-no' : 'text-yes'}`}>{bet.outcome === 'NO' ? 'No' : 'Yes'}</span>
            </Cell>
            <Cell className='hidden sm:table-cell'>
              <OutcomeChip outcome={bet.outcome} label={bet.outcome === 'NO' ? 'No' : 'Yes'} />
            </Cell>
            <Cell className='text-right'>
              <CoinAmount value={toNumber(bet.amount)} />
            </Cell>
            <Cell className='hidden text-right tabular text-fg-secondary md:table-cell'>{formatProbability(toNumber(bet.probability))}</Cell>
            <Cell className='text-right text-fg-muted'>
              {bet.placedAt && (
                <time dateTime={bet.placedAt} title={formatDateTime(bet.placedAt)} className='tabular'>
                  {formatRelative(bet.placedAt)}
                </time>
              )}
            </Cell>
          </tr>
        ))}
      </ActivityTable>
      <FreshnessNote freshness={freshness} what='Trades' />
      <Pager page={page} hasNext={hasNext} onPage={setPage} label='Trades' />
    </ActivityState>
  );
};

const POSITION_COLUMNS = [
  { key: 'user', label: 'Trader', className: 'w-[32%] sm:w-auto' },
  { key: 'answer', label: 'Answer', className: 'w-[30%] sm:w-[28%]' },
  { key: 'side', label: 'Side', className: 'w-[14%] sm:w-[14%]' },
  { key: 'shares', label: 'Shares', className: 'hidden w-[12%] text-right sm:table-cell' },
  { key: 'value', label: 'Value', className: 'w-[24%] text-right sm:w-[14%]' },
];

const GroupedPositions = ({ groupId, token }: { groupId: Id; token: string | null | undefined }) => {
  const { rows, hasNext, freshness, error, loading, page, setPage } = useGroupedPage(groupId, 'positions', token, true);
  if (!token) {
    return (
      <div className='space-y-3 py-8 text-center'>
        <p className='text-body-sm text-fg-secondary'>Log in to see who holds which answers.</p>
        <LoginModalButton className='btn btn-secondary'>Log in</LoginModalButton>
      </div>
    );
  }
  const holdings = rows.flatMap((position) =>
    (position.answers || []).flatMap((answer) =>
      ([
        ['YES', toNumber(answer.yesSharesOwned)],
        ['NO', toNumber(answer.noSharesOwned)],
      ] as const)
        .filter(([, shares]) => shares > 0)
        .map(([side, shares]) => ({ username: position.username, answerLabel: answer.answerLabel, answerMarketId: answer.answerMarketId, side, shares, value: toNumber(answer.value) }))
    )
  );
  return (
    <ActivityState loading={loading && rows.length === 0} error={error} empty={holdings.length === 0} emptyText='Nobody holds shares yet.'>
      <ActivityTable caption='Open positions by trader and answer' columns={POSITION_COLUMNS}>
        {holdings.map((h) => (
          <tr key={`${h.username}-${h.answerMarketId}-${h.side}`}>
            <Cell className='min-w-0'>
              <UserLink username={h.username} />
            </Cell>
            <Cell className='min-w-0'>
              <AnswerLink marketId={h.answerMarketId} label={h.answerLabel} />
            </Cell>
            <Cell>
              <span className={`text-body-sm font-semibold ${h.side === 'NO' ? 'text-no' : 'text-yes'}`}>{h.side === 'NO' ? 'No' : 'Yes'}</span>
            </Cell>
            <Cell className='hidden text-right tabular text-fg-secondary sm:table-cell'>{formatNumber(h.shares)}</Cell>
            <Cell className='text-right'>
              <CoinAmount value={h.value} />
            </Cell>
          </tr>
        ))}
      </ActivityTable>
      <FreshnessNote freshness={freshness} what='Positions' />
      <Pager page={page} hasNext={hasNext} onPage={setPage} label='Positions' />
    </ActivityState>
  );
};

const LEADER_COLUMNS = [
  { key: 'rank', label: <span className='sr-only'>Rank</span>, className: 'w-10' },
  { key: 'user', label: 'Trader' },
  { key: 'profit', label: 'Profit', className: 'w-24 text-right' },
  { key: 'value', label: 'Value', className: 'hidden w-24 text-right md:table-cell' },
  { key: 'spent', label: 'Spent', className: 'hidden w-24 text-right md:table-cell' },
];

const GroupedLeaderboard = ({ groupId }: { groupId: Id }) => {
  const { rows, hasNext, freshness, error, loading, page, setPage } = useGroupedPage(groupId, 'leaderboard');
  return (
    <ActivityState loading={loading && rows.length === 0} error={error} empty={rows.length === 0} emptyText='No participants yet.'>
      <ActivityTable caption='Traders ranked by profit across every answer' columns={LEADER_COLUMNS}>
        {rows.map((entry) => (
          <tr key={entry.username}>
            <Cell className={`align-top tabular ${entry.rank <= 3 ? 'font-bold text-fg' : 'text-fg-muted'}`}>{entry.rank}</Cell>
            <Cell className='min-w-0'>
              <UserLink username={entry.username} />
              {entry.answers?.length > 0 && (
                <p className='truncate text-caption text-fg-muted'>
                  {entry.answers.map((a) => `${a.answerLabel} ${toNumber(a.profit) > 0 ? '+' : ''}${formatNumber(toNumber(a.profit))}`).join(' · ')}
                </p>
              )}
            </Cell>
            <Cell className='text-right align-top'>
              <ProfitAmount value={toNumber(entry.profit)} />
            </Cell>
            <Cell className='hidden text-right align-top text-fg-secondary md:table-cell'>
              <CoinAmount value={toNumber(entry.currentValue)} />
            </Cell>
            <Cell className='hidden text-right align-top text-fg-secondary md:table-cell'>
              <CoinAmount value={toNumber(entry.totalSpent)} />
            </Cell>
          </tr>
        ))}
      </ActivityTable>
      <FreshnessNote freshness={freshness} what='Leaderboard' />
      <Pager page={page} hasNext={hasNext} onPage={setPage} label='Leaderboard' />
    </ActivityState>
  );
};

const GroupedActivityTabs = ({ groupId, token }: { groupId: Id; token: string | null | undefined }) => {
  const [tab, setTab] = useState('bets');
  return (
    <Tabs
      label='Market activity'
      value={tab}
      onChange={setTab}
      tabs={[
        { id: 'bets', label: 'Trades', content: <GroupedBets groupId={groupId} /> },
        { id: 'positions', label: 'Positions', content: <GroupedPositions groupId={groupId} token={token} /> },
        { id: 'leaderboard', label: 'Leaderboard', content: <GroupedLeaderboard groupId={groupId} /> },
      ]}
    />
  );
};

export default GroupedActivityTabs;
