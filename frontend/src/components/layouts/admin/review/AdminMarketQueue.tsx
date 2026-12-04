import { useEffect, useState } from 'react';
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
import { reviewPageSize, reviewRowKey, withAdminReviewRateLimitRetry } from './reviewUtils';
import type { LifecycleRow } from '../../profile/MarketLifecycleTable';
import type { AdminMarketTag, LifecycleMarket } from '../../../../api/types';

export const AdminMarketQueue = ({ status }: { status: string }) => {
  const { token } = useAuth();
  const [markets, setMarkets] = useState<LifecycleMarket[]>([]);
  const [activeTags, setActiveTags] = useState<AdminMarketTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
  const [tagForms, setTagForms] = useState<Record<string, string[]>>({});
  const [busyMarketId, setBusyMarketId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalMarkets, setTotalMarkets] = useState(0);

  const tagEditingEnabled = status === 'proposed' || status === 'published';

  const loadMarkets = async ({ query = searchQuery, pageNumber = page }: { query?: string; pageNumber?: number } = {}) => {
    setLoading(true);
    setError('');
    try {
      const data = await withAdminReviewRateLimitRetry(() => listAdminLifecycleMarkets({
        token,
        status,
        query,
        limit: reviewPageSize,
        offset: pageNumber * reviewPageSize,
      }));
      setMarkets(data.markets || []);
      setTotalMarkets(Number(data.total || 0));
    } catch (err) {
      setError((err as Error).message || 'Unable to load market queue.');
      setMarkets([]);
      setTotalMarkets(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
  }, [status, searchQuery]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      loadMarkets({ query: searchQuery, pageNumber: page });
    }, 300);

    return () => {
      window.clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, token, searchQuery, page]);

  useEffect(() => {
    if (!token || !tagEditingEnabled) {
      return;
    }

    let ignore = false;
    const loadActiveTags = async () => {
      try {
        const result = await withAdminReviewRateLimitRetry(() => listAdminMarketTags({ token, includeInactive: false }));
        if (!ignore) {
          setActiveTags(result.tags || []);
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Unable to load active market tags.');
        }
      }
    };

    loadActiveTags();

    return () => {
      ignore = true;
    };
  }, [token, tagEditingEnabled]);

  const approveMarket = async (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    setBusyMarketId(key);
    setError('');
    setSuccessMessage('');
    try {
      if (market?.isMarketGroup) {
        // Group rows always carry their group link.
        await approveProposedMarketGroup({ groupId: market.marketGroup!.id, token });
      } else {
        await approveProposedMarket({ marketId: market.id, token });
      }
      await loadMarkets({ query: searchQuery, pageNumber: page });
    } catch (err) {
      setError((err as Error).message || 'Unable to approve market.');
    } finally {
      setBusyMarketId(null);
    }
  };

  const rejectMarket = async (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    const reason = rejectionReasons[key];
    setBusyMarketId(key);
    setError('');
    setSuccessMessage('');
    try {
      if (market?.isMarketGroup) {
        // Group rows always carry their group link.
        await rejectProposedMarketGroup({ groupId: market.marketGroup!.id, token, reason });
      } else {
        await rejectProposedMarket({ marketId: market.id, token, reason });
      }
      setRejectionReasons((current) => ({ ...current, [key]: '' }));
      await loadMarkets({ query: searchQuery, pageNumber: page });
    } catch (err) {
      setError((err as Error).message || 'Unable to reject market.');
    } finally {
      setBusyMarketId(null);
    }
  };

  const updateMarketInQueue = (updatedMarket: LifecycleMarket) => {
    setMarkets((current) => current.map((market) => (
      market.id === updatedMarket.id ? { ...market, ...updatedMarket } : market
    )));
  };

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
    setError('');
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
        setMarkets((current) => current.map((row) => (
          reviewRowKey(row) === key
            ? { ...row, ...updatedGroup }
            : row
        )));
      } else {
        const updatedMarket = await updateMarketTags({ marketId: market.id, token, tagSlugs });
        updateMarketInQueue(updatedMarket);
      }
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
      setError((err as Error).message || 'Unable to update market tags.');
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
