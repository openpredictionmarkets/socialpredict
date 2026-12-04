import { useEffect, useState } from 'react';
import { useAuth } from '../../helpers/AuthContent';
import MarketLifecycleTable, { groupLifecycleMarketRows } from '../../components/layouts/profile/MarketLifecycleTable';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { listMyLifecycleMarkets } from '../../api/lifecycleMarketsApi';
import { ErrorMessage, ProfilePaginationControls, SearchField } from './ProfileControls';
import { PROFILE_PAGE_SIZE } from './profileUtils';
import { lifecycleShortLabelByStatus } from './profileTabs';
import type { LifecycleRow } from '../../components/layouts/profile/MarketLifecycleTable';

export const ProfileMarketLifecycleTab = ({ status }: { status: string }) => {
  const { token } = useAuth();
  const [markets, setMarkets] = useState<LifecycleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalMarkets, setTotalMarkets] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [status, searchQuery]);

  useEffect(() => {
    let ignore = false;

    const loadMarkets = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await listMyLifecycleMarkets({
          token,
          status,
          query: searchQuery,
          limit: PROFILE_PAGE_SIZE,
          offset: page * PROFILE_PAGE_SIZE,
        });
        if (!ignore) {
          const rows = groupLifecycleMarketRows(data.markets || []);
          setMarkets(rows);
          setTotalMarkets(Number.isFinite(Number(data.total)) ? Number(data.total) : rows.length);
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Unable to load market queue.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    const timeoutId = window.setTimeout(loadMarkets, 300);
    return () => {
      ignore = true;
      window.clearTimeout(timeoutId);
    };
  }, [status, token, searchQuery, page]);

  const pageInfo = {
    currentPage: page,
    start: page * PROFILE_PAGE_SIZE,
    total: totalMarkets,
    rows: markets,
    hasPrevious: page > 0,
    hasNext: page * PROFILE_PAGE_SIZE + markets.length < totalMarkets,
  };

  return (
    <div className='grid gap-4'>
      {error && <ErrorMessage message={error} />}
      <SearchField
        id={`profile-market-search-${status}`}
        label='Search markets'
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder={`Search ${status} markets by title or description`}
        busy={loading}
      />
      {loading ? (
        <LoadingSpinner label='Loading markets' />
      ) : (
        <>
          <MarketLifecycleTable markets={pageInfo.rows} emptyMessage={`No ${status} markets.`} />
          <ProfilePaginationControls label={`${lifecycleShortLabelByStatus[status] || status} markets`} pageInfo={pageInfo} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};
