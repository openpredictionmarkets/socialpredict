import React from 'react';
import { queryKeys } from '../../../../api/queryKeys';
import { usePagedActivity } from '../../../activity/usePagedActivity';
import { getMarketLabels } from '../../../../utils/labelMapping';
import { useAuth } from '../../../../helpers/AuthContent';
import { formatNumber } from '../../../../utils/format';
import { CoinAmount } from '../../../ui/Market';
import { ActivityState, FreshnessNote, Pager, UserLink } from '../../../activity/ActivityKit';
import LoginModalButton from '../../../modals/login/LoginModalClick';
import type { MarketPosition, MarketPositionsResponse } from '../../../../api/types';
import type { LabelSource } from '../../../../utils/labelMapping';

interface SideListProps {
  title: string;
  tone: 'yes' | 'no';
  rows: MarketPosition[];
  sharesKey: 'yesSharesOwned' | 'noSharesOwned';
}


const SideList = ({ title, tone, rows, sharesKey }: SideListProps) => (
  <section aria-label={`Holders of ${title}`} className='min-w-0'>
    <h3 className='mb-1 flex items-center gap-2 border-b border-border-subtle pb-2 text-body-sm font-semibold text-fg'>
      <span aria-hidden='true' className={`h-2 w-2 shrink-0 rounded-full ${tone === 'yes' ? 'bg-yes' : 'bg-no'}`} />
      <span className='truncate'>{title}</span>
      <span className='ml-auto text-caption font-normal text-fg-muted tabular'>{rows.length}</span>
    </h3>
    {rows.length === 0 ? (
      <p className='py-4 text-body-sm text-fg-muted'>No holders.</p>
    ) : (
      <ul className='divide-y divide-border-subtle'>
        {rows.map((pos) => (
          <li key={pos.username} className='flex items-center gap-3 py-2.5 text-body-sm'>
            <div className='min-w-0 flex-1'>
              <UserLink username={pos.username} />
            </div>
            <span className='shrink-0 text-fg-secondary tabular'>
              {formatNumber(pos[sharesKey])} <span className='text-fg-muted'>sh</span>
            </span>
            <CoinAmount value={pos.value} className='w-16 shrink-0 justify-end text-fg' />
          </li>
        ))}
      </ul>
    )}
  </section>
);

const heldLargestFirst = (rows: MarketPosition[]) =>
  rows
    .filter((p) => p.noSharesOwned > 0 || p.yesSharesOwned > 0)
    .sort((a, b) => b.noSharesOwned + b.yesSharesOwned - (a.noSharesOwned + a.yesSharesOwned));

const PositionsActivityLayout = ({ marketId, market }: { marketId: string | number; market?: LabelSource }) => {
  const { token } = useAuth();
  const { rows: positions, hasNext: hasNextPage, freshness, loading, error: failed, page, setPage } = usePagedActivity<MarketPositionsResponse, MarketPosition>({
    baseKey: queryKeys.market(marketId).concat('positions'),
    path: `/v0/markets/positions/${marketId}`,
    token,
    // The backend sends { positions, freshness }; the bare-array branch is a fallback it never takes.
    parse: (raw) => ({ rows: Array.isArray(raw?.positions) ? raw.positions : Array.isArray(raw) ? raw : [], freshness: raw?.freshness || null }),
    shape: heldLargestFirst,
    enabled: Boolean(marketId && token),
  });
  const error = failed ? 'Positions could not be loaded.' : '';
  const labels = market ? getMarketLabels(market) : { yes: 'YES', no: 'NO' };

  if (!token) {
    return (
      <div className='space-y-3 py-8 text-center'>
        <p className='text-body-sm text-fg-secondary'>Log in to see who holds which side.</p>
        <LoginModalButton className='btn btn-secondary'>Log in</LoginModalButton>
      </div>
    );
  }

  return (
    <ActivityState loading={loading && positions.length === 0} error={error} empty={positions.length === 0} emptyText='Nobody holds shares yet.'>
      <div className='grid gap-6 sm:grid-cols-2'>
        <SideList title={labels.yes} tone='yes' sharesKey='yesSharesOwned' rows={positions.filter((p) => p.yesSharesOwned > 0)} />
        <SideList title={labels.no} tone='no' sharesKey='noSharesOwned' rows={positions.filter((p) => p.noSharesOwned > 0)} />
      </div>
      <FreshnessNote freshness={freshness} what='Positions' />
      <Pager page={page} hasNext={hasNextPage} onPage={setPage} label='Positions' />
    </ActivityState>
  );
};

export default PositionsActivityLayout;
