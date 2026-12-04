import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../../api/queryKeys';
import { usePagedSearchQuery } from '../../../../hooks/usePagedSearchQuery';
import { useAuth } from '../../../../helpers/AuthContent';
import MarketLifecycleTable from '../../profile/MarketLifecycleTable';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import { reassignMarketGroupSteward, reassignMarketSteward } from '../../../../api/moderationApi';
import { listAdminLifecycleMarkets } from '../../../../api/lifecycleMarketsApi';
import { listAdminUsers } from '../../../../api/adminUsersApi';
import { ReviewNotices, ReviewPaginationControls, ReviewSearchBox } from './ReviewControls';
import { reviewPageSize, reviewRowKey } from './reviewUtils';

import { StewardshipActions } from './StewardshipActions';
import type { LifecycleRow } from '../../profile/MarketLifecycleTable';
import type { AdminUser, AdminUsersResponse, LifecycleMarket, MarketGroupReview } from '../../../../api/types';
import type { StewardForm } from './StewardshipActions';

const isActiveModerator = (user: AdminUser | null | undefined) => (
  user?.usertype === 'MODERATOR' && (user.moderatorStatus || 'active') === 'active'
);

const activeModerators = (data: AdminUsersResponse) => (data.users || []).filter(isActiveModerator);

export const MarketStewardshipQueue = () => {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busyMarketId, setBusyMarketId] = useState<string | null>(null);
  const [stewardForms, setStewardForms] = useState<Record<string, StewardForm>>({});

  // Under ['admin', 'users'], so promoting or suspending a moderator refreshes this list too.
  const moderatorsQuery = useQuery({
    queryKey: queryKeys.adminUsers({ limit: 250 }),
    queryFn: () => listAdminUsers({ token, limit: 250 }),
    select: activeModerators,
    enabled: Boolean(token),
    staleTime: 0,
  });
  const moderators = moderatorsQuery.data || [];
  const moderatorsLoading = moderatorsQuery.isPending;

  const { query, search: searchQuery, setSearch: setSearchQuery, page, setPage, patch } = usePagedSearchQuery({
    filter: 'all',
    queryKey: (params) => queryKeys.reviewQueue('stewardship', params),
    fetchPage: ({ filter, search, page: pageNumber }) => listAdminLifecycleMarkets({
      token,
      status: filter,
      query: search,
      limit: reviewPageSize,
      offset: pageNumber * reviewPageSize,
    }),
    enabled: Boolean(token),
  });
  const markets = (!query.isError && query.data?.markets) || [];
  const totalMarkets = query.isError ? 0 : Number(query.data?.total || 0);
  const loading = query.isFetching;
  const error = actionError
    || (query.isError ? query.error.message || 'Unable to load stewardship markets.' : '')
    || (moderatorsQuery.isError ? moderatorsQuery.error.message || 'Unable to load active moderators.' : '');

  const updateStewardForm = (marketKey: string, updates: StewardForm) => {
    setStewardForms((current) => ({
      ...current,
      [marketKey]: {
        ...(current[marketKey] || {}),
        ...updates,
      },
    }));
  };

  const stewardFormFor = (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    const currentSteward = market.stewardUsername || market.creatorUsername || '';
    return {
      stewardUsername: currentSteward,
      reason: '',
      ...(stewardForms[key] || {}),
    };
  };

  const patchRows = (update: (row: LifecycleMarket) => LifecycleMarket) => patch((data) => ({ ...data, markets: (data.markets || []).map(update) }));

  const updateMarketInQueues = (updatedMarket: LifecycleMarket | MarketGroupReview, originalMarket: LifecycleRow) => {
    if (originalMarket?.isMarketGroup) {
      const groupID = originalMarket.marketGroup?.id || updatedMarket.id;
      patchRows((market) => (
        market.marketGroup?.id === groupID
          ? {
            ...market,
            stewardUsername: updatedMarket.stewardUsername,
            marketGroup: {
              ...(market.marketGroup || {}),
              stewardUsername: updatedMarket.stewardUsername,
            },
          }
          : market
      ));
      queryClient.invalidateQueries({ queryKey: queryKeys.group(groupID) });
      return;
    }

    patchRows((market) => (market.id === updatedMarket.id ? { ...market, ...updatedMarket } : market));
    queryClient.invalidateQueries({ queryKey: queryKeys.market(updatedMarket.id) });
  };

  const reassignSteward = async (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    const form = stewardFormFor(market);
    setBusyMarketId(key);
    setActionError('');
    setSuccessMessage('');
    try {
      const updatedMarket = market.isMarketGroup
        ? await reassignMarketGroupSteward({
          // Group rows always carry their group link.
          groupId: market.marketGroup!.id,
          token,
          stewardUsername: form.stewardUsername,
          reason: form.reason,
        })
        : await reassignMarketSteward({
          marketId: market.id,
          token,
          stewardUsername: form.stewardUsername,
          reason: form.reason,
        });
      updateMarketInQueues(updatedMarket, market);
      setStewardForms((current) => ({
        ...current,
        [key]: {
          stewardUsername: updatedMarket.stewardUsername || form.stewardUsername,
          reason: '',
        },
      }));
      setSuccessMessage(`${market.isMarketGroup ? 'Market group' : 'Market'} ${updatedMarket.id} steward reassigned to ${updatedMarket.stewardUsername}.`);
    } catch (err) {
      setActionError((err as Error).message || 'Unable to reassign market steward.');
    } finally {
      setBusyMarketId(null);
    }
  };

  const renderStewardshipActions = (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    return (
      <StewardshipActions
        market={market}
        form={stewardFormFor(market)}
        moderators={moderators}
        busy={busyMarketId === key}
        onChange={(updates) => updateStewardForm(key, updates)}
        onSubmit={() => reassignSteward(market)}
      />
    );
  };

  if (loading && !markets.length) {
    return <LoadingSpinner />;
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="rounded-md border border-info/40 bg-info-subtle px-3 py-2.5 text-body-sm text-fg">
        <p className="text-fg-secondary">
          Creator stays immutable. Reassign a market steward when a moderator is suspended,
          unavailable, conflicted, or no longer responsible for resolving the market.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2">
        <ReviewSearchBox
          id="stewardship-market-search"
          label="Search stewardship markets"
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search title or description across proposed, published, closed, and resolved markets"
          loading={loading}
        />
        <p className="text-caption text-fg-muted">
          Rejected and cancelled markets are excluded from stewardship governance.
        </p>
      </div>
      <ReviewNotices error={error} success={successMessage} />
      {!moderatorsLoading && moderators.length === 0 && (
        <div role="status" className="rounded-md border border-warning/40 bg-warning-subtle px-3 py-2.5 text-body-sm text-fg">
          No active moderators are available for stewardship reassignment.
        </div>
      )}
      <ReviewPaginationControls
        page={page}
        visibleCount={markets.length}
        totalCount={totalMarkets}
        hasPrevious={page > 0}
        hasNext={(page + 1) * reviewPageSize < totalMarkets}
        onPrevious={() => setPage((current) => Math.max(0, current - 1))}
        onNext={() => setPage((current) => current + 1)}
        loading={loading}
      />
      <MarketLifecycleTable
        markets={markets}
        emptyMessage="No markets found for stewardship governance."
        showCreator
        showSteward
        actions={renderStewardshipActions}
      />
      <ReviewPaginationControls
        page={page}
        visibleCount={markets.length}
        totalCount={totalMarkets}
        hasPrevious={page > 0}
        hasNext={(page + 1) * reviewPageSize < totalMarkets}
        onPrevious={() => setPage((current) => Math.max(0, current - 1))}
        onNext={() => setPage((current) => current + 1)}
        loading={loading}
      />
    </div>
  );
};
