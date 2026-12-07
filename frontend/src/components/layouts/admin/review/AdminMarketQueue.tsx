import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidateAfterReview, queryKeys } from '../../../../api/queryKeys';
import { usePagedSearchQuery } from '../../../../hooks/usePagedSearchQuery';
import { useAuth } from '../../../../helpers/AuthContent';
import MarketLifecycleTable from '../../profile/MarketLifecycleTable';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import {
  approveProposedMarket,
  approveProposedMarketGroup,
  rejectProposedMarket,
  rejectProposedMarketGroup,
  updateMarketGroupTags,
  updateMarketTags,
} from '../../../../api/moderationApi';
import { listAdminLifecycleMarkets } from '../../../../api/lifecycleMarketsApi';
import { listAdminMarketTags } from '../../../../api/marketTagsApi';
import { GovernanceAutoApprovalSetting } from './GovernanceAutoApprovalSetting';
import { MarketTagEditor } from './MarketTagEditor';
import { marketTagSlugs, reviewMarketTagTargetIds } from './marketTags';
import { ProposalDecision } from './ProposalDecision';
import { ReviewNotices, ReviewPaginationControls, ReviewSearchBox } from './ReviewControls';
import { reviewPageSize, reviewRowKey } from './reviewUtils';

import type { LifecycleRow } from '../../profile/MarketLifecycleTable';
import type { LifecycleMarket } from '../../../../api/types';

export const AdminMarketQueue = ({ status }: { status: string }) => {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
  const [tagForms, setTagForms] = useState<Record<string, string[]>>({});
  const [busyMarketId, setBusyMarketId] = useState<string | null>(null);

  const tagEditingEnabled = status === 'proposed' || status === 'published';

  const { query, search: searchQuery, setSearch: setSearchQuery, page, setPage, patch } = usePagedSearchQuery({
    filter: status,
    queryKey: (params) => queryKeys.reviewQueue('markets', params),
    fetchPage: ({ filter, search, page: pageNumber }) => listAdminLifecycleMarkets({
      token,
      status: filter,
      query: search,
      limit: reviewPageSize,
      offset: pageNumber * reviewPageSize,
    }),
  });
  const markets = (!query.isError && query.data?.markets) || [];
  const totalMarkets = query.isError ? 0 : Number(query.data?.total || 0);
  const loading = query.isFetching;

  // Shared with the CMS layout editor, which lists the same active tags.
  const tagsQuery = useQuery({
    queryKey: queryKeys.admin('market-tags', 'active'),
    queryFn: () => listAdminMarketTags({ token, includeInactive: false }),
    enabled: Boolean(token) && tagEditingEnabled,
    staleTime: 0,
  });
  const activeTags = tagsQuery.data?.tags || [];

  const error = actionError
    || (query.isError ? query.error.message || 'Unable to load market queue.' : '')
    || (tagsQuery.isError ? tagsQuery.error.message || 'Unable to load active market tags.' : '');

  // Publishing or rejecting changes the creator's lists and, once published, the public feeds and market pages.
  const afterDecision = (market: LifecycleRow) => invalidateAfterReview(queryClient, {
    marketIds: reviewMarketTagTargetIds(market),
    groupId: market.marketGroup?.id,
    usernames: [market.creatorUsername],
    feeds: true,
  });

  const approveMarket = async (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    setBusyMarketId(key);
    setActionError('');
    setSuccessMessage('');
    try {
      if (market?.isMarketGroup) {
        // Group rows always carry their group link.
        await approveProposedMarketGroup({ groupId: market.marketGroup!.id, token });
      } else {
        await approveProposedMarket({ marketId: market.id, token });
      }
      await afterDecision(market);
    } catch (err) {
      setActionError((err as Error).message || 'Unable to approve market.');
    } finally {
      setBusyMarketId(null);
    }
  };

  const rejectMarket = async (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    const reason = rejectionReasons[key];
    setBusyMarketId(key);
    setActionError('');
    setSuccessMessage('');
    try {
      if (market?.isMarketGroup) {
        // Group rows always carry their group link.
        await rejectProposedMarketGroup({ groupId: market.marketGroup!.id, token, reason });
      } else {
        await rejectProposedMarket({ marketId: market.id, token, reason });
      }
      setRejectionReasons((current) => ({ ...current, [key]: '' }));
      await afterDecision(market);
    } catch (err) {
      setActionError((err as Error).message || 'Unable to reject market.');
    } finally {
      setBusyMarketId(null);
    }
  };

  const patchRows = (update: (row: LifecycleMarket) => LifecycleMarket) => patch((data) => ({ ...data, markets: (data.markets || []).map(update) }));

  const tagSlugsForForm = (market: LifecycleRow) => tagForms[reviewRowKey(market)] || marketTagSlugs(market);

  const toggleMarketTag = (market: LifecycleRow, slug: string) => {
    const key = reviewRowKey(market);
    setTagForms((current) => {
      const selected = current[key] || marketTagSlugs(market);
      const next = selected.includes(slug)
        ? selected.filter((item) => item !== slug)
        : [...selected, slug].sort();
      return { ...current, [key]: next };
    });
  };

  const saveMarketTags = async (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    const targetIds = reviewMarketTagTargetIds(market);
    const tagSlugs = tagSlugsForForm(market);
    setBusyMarketId(key);
    setActionError('');
    setSuccessMessage('');
    try {
      if (!market.isMarketGroup && !targetIds.length) {
        throw new Error('No market IDs were found for tag assignment.');
      }
      if (market.isMarketGroup) {
        const groupId = market.marketGroup?.id || market.id;
        if (!groupId) {
          throw new Error('No market group ID was found for tag assignment.');
        }
        const updatedGroup = await updateMarketGroupTags({ groupId, token, tagSlugs });
        patchRows((row) => (reviewRowKey(row) === key ? { ...row, ...updatedGroup } : row));
        queryClient.invalidateQueries({ queryKey: queryKeys.group(groupId) });
      } else {
        const updatedMarket = await updateMarketTags({ marketId: market.id, token, tagSlugs });
        patchRows((row) => (row.id === updatedMarket.id ? { ...row, ...updatedMarket } : row));
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.feeds() });
      targetIds.forEach((id) => queryClient.invalidateQueries({ queryKey: queryKeys.market(id) }));
      setTagForms((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      setSuccessMessage(
        market.isMarketGroup
          ? `Updated tags for grouped market ${market.marketGroup?.id || market.id}.`
          : `Updated tags for market ${market.id}.`,
      );
    } catch (err) {
      setActionError((err as Error).message || 'Unable to update market tags.');
    } finally {
      setBusyMarketId(null);
    }
  };

  const renderActions = (market: LifecycleRow) => {
    if (!tagEditingEnabled) {
      return null;
    }
    const key = reviewRowKey(market);

    return (
      <div className="grid min-w-0 gap-3">
        <MarketTagEditor
          market={market}
          activeTags={activeTags}
          selectedSlugs={tagSlugsForForm(market)}
          busy={busyMarketId === key}
          onToggle={(slug) => toggleMarketTag(market, slug)}
          onSave={() => saveMarketTags(market)}
        />
        {status === 'proposed' && (
          <ProposalDecision
            market={market}
            busy={busyMarketId === key}
            reason={rejectionReasons[key] || ''}
            onReasonChange={(reason) => setRejectionReasons((current) => ({
              ...current,
              [key]: reason,
            }))}
            onApprove={() => approveMarket(market)}
            onReject={() => rejectMarket(market)}
          />
        )}
      </div>
    );
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {status === 'proposed' && (
        <GovernanceAutoApprovalSetting
          settingKey="autoApproveMarketProposals"
          title="Auto-approve new market proposals"
          description="When enabled, new moderator-created proposals become published and tradable immediately."
          savedMessage="Market proposal auto-approval setting saved."
        />
      )}
      <ReviewNotices error={error} success={successMessage} />
      <ReviewSearchBox
        id={`market-review-search-${status}`}
        label="Search markets"
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={`Search ${status} markets by title or description`}
        loading={loading}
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
      <MarketLifecycleTable
        markets={markets}
        emptyMessage={`No ${status} markets found.`}
        showCreator
        showSteward
        actions={tagEditingEnabled ? renderActions : null}
      />
    </div>
  );
};
