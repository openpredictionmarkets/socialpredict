import { useMemo, useState } from 'react';
import { queryKeys } from '../../api/queryKeys';
import { usePagedSearchQuery } from '../../hooks/usePagedSearchQuery';
import { useAuth } from '../../helpers/AuthContent';
import MarketLifecycleTable, { groupLifecycleMarketRows } from '../../components/layouts/profile/MarketLifecycleTable';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { listMyLifecycleMarkets } from '../../api/lifecycleMarketsApi';
import { ErrorMessage, ProfilePaginationControls, SearchField } from './ProfileControls';
import { PROFILE_PAGE_SIZE } from './profileUtils';
import { lifecycleShortLabelByStatus } from './profileTabs';
import type { LifecycleMarketsResponse } from '../../api/types';

export const ProfileMarketLifecycleTab = ({ status }: { status: string }) => {
  const { token, username } = useAuth();
  const { query, search: searchQuery, setSearch: setSearchQuery, page, setPage } = usePagedSearchQuery({
    filter: status,
    queryKey: (params) => queryKeys.profileLifecycle(username, params),
    fetchPage: ({ filter, search, page: pageNumber }) => listMyLifecycleMarkets({
      token,
      status: filter,
      query: search,
      limit: PROFILE_PAGE_SIZE,
      offset: pageNumber * PROFILE_PAGE_SIZE,
    }),
  });
  // A failed load keeps the last rows that did load, under the error.
  const [shown, setShown] = useState<LifecycleMarketsResponse | undefined>(undefined);
  if (query.data && query.data !== shown) setShown(query.data);
  const markets = useMemo(() => groupLifecycleMarketRows(shown?.markets || []), [shown]);
  const totalMarkets = Number.isFinite(Number(shown?.total)) ? Number(shown!.total) : markets.length;
  const loading = query.isFetching;
  const error = query.isError ? query.error.message || 'Unable to load market queue.' : '';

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
