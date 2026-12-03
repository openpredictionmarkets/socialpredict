import React, { useEffect, useState } from 'react';
import { API_URL } from '../../../../config';
import { getMarketLabels } from '../../../../utils/labelMapping';
import { unwrapApiResponse } from '../../../../utils/apiResponse';
import { useAuth } from '../../../../helpers/AuthContent';
import { formatNumber } from '../../../../utils/format';
import { CoinAmount } from '../../../ui/Market';
import { ActivityState, FreshnessNote, Pager, UserLink } from '../../../activity/ActivityKit';
import LoginModalButton from '../../../modals/login/LoginModalClick';

const PAGE_SIZE = 20;

const SideList = ({ title, tone, rows, sharesKey }) => (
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

const PositionsActivityLayout = ({ marketId, market, refreshTrigger }) => {
  const [positions, setPositions] = useState([]);
  const [freshness, setFreshness] = useState(null);
  const [page, setPage] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { token } = useAuth();
  const labels = market ? getMarketLabels(market) : { yes: 'YES', no: 'NO' };

  useEffect(() => {
    setPage(0);
  }, [marketId, refreshTrigger, token]);

  useEffect(() => {
    let ignore = false;
    const fetchPositions = async () => {
      if (!token) {
        setPositions([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/v0/markets/positions/${marketId}?limit=${PAGE_SIZE + 1}&offset=${page * PAGE_SIZE}`, {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        });
        if (!response.ok) throw new Error(response.statusText);
        const raw = unwrapApiResponse(await response.json());
        const rows = Array.isArray(raw?.positions) ? raw.positions : Array.isArray(raw) ? raw : [];
        if (ignore) return;
        setPositions(
          rows
            .slice(0, PAGE_SIZE)
            .filter((p) => p.noSharesOwned > 0 || p.yesSharesOwned > 0)
            .sort((a, b) => b.noSharesOwned + b.yesSharesOwned - (a.noSharesOwned + a.yesSharesOwned))
        );
        setFreshness(raw?.freshness || null);
        setHasNextPage(rows.length > PAGE_SIZE);
        setError('');
      } catch {
        if (ignore) return;
        setPositions([]);
        setFreshness(null);
        setHasNextPage(false);
        setError('Positions could not be loaded.');
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    fetchPositions();
    return () => {
      ignore = true;
    };
  }, [marketId, refreshTrigger, token, page]);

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
