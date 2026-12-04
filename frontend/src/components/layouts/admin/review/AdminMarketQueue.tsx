import { useEffect, useState } from 'react';
import { useAuth } from '../../../../helpers/AuthContent';
import Icon from '../../../ui/Icon';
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
import { ReviewPaginationControls, ReviewSearchBox } from './ReviewControls';
import { reviewPageSize, reviewRowKey, withAdminReviewRateLimitRetry } from './reviewUtils';
import type { LifecycleRow } from '../../profile/MarketLifecycleTable';
import type { AdminMarketTag, LifecycleMarket } from '../../../../api/types';

const maxMarketTagsPerMarket = 5;
const marketTagSlugs = (market: LifecycleRow) => (market.tags || [])
  .map((tag) => tag.slug)
  .filter(Boolean)
  .sort();

const sameTagSlugs = (left: string[], right: string[]) => (
  JSON.stringify([...left].sort()) === JSON.stringify([...right].sort())
);

const reviewMarketTagTargetIds = (market: LifecycleRow) => {
  if (market?.isMarketGroup) {
    return Array.from(new Set(
      (market.childMarkets || [])
        .map((child) => child.id)
        .filter(Boolean),
    ));
  }
  return market?.id ? [market.id] : [];
};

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

  const renderTagEditor = (market: LifecycleRow) => {
    if (!tagEditingEnabled) {
      return null;
    }
    const activeBySlug = new Map(activeTags.map((tag) => [tag.slug, tag]));
    const tagChoices = [
      ...activeTags,
      ...(market.tags || []).filter((tag) => tag.slug && !activeBySlug.has(tag.slug)),
    ];
    const selectedSlugs = tagSlugsForForm(market);
    const originalSlugs = marketTagSlugs(market);
    const changed = !sameTagSlugs(selectedSlugs, originalSlugs);
    const atLimit = selectedSlugs.length >= maxMarketTagsPerMarket;
    const key = reviewRowKey(market);
    const targetCount = reviewMarketTagTargetIds(market).length;

    return (
      <div className="grid gap-2 rounded-md bg-surface-2 p-3">
        <div>
          <div className="text-body-sm font-medium text-fg">
            Admin tag adjustment
          </div>
          <p className="mt-0.5 text-caption text-fg-muted">
            {market.isMarketGroup
              ? `Add or remove active tags across all ${targetCount || 'grouped'} answer markets.`
              : 'Add or remove active tags before or after publication.'}
          </p>
        </div>
        {tagChoices.length ? (
          <div className="flex flex-wrap gap-1.5">
            {tagChoices.map((tag) => {
              const selected = selectedSlugs.includes(tag.slug);
              const disabled = !selected && (atLimit || !tag.isActive);
              return (
                <button
                  key={tag.slug}
                  type="button"
                  disabled={disabled || busyMarketId === key}
                  onClick={() => toggleMarketTag(market, tag.slug)}
                  aria-pressed={selected}
                  className={`inline-flex h-8 max-w-full items-center gap-1 rounded-sm border px-2.5 text-caption font-semibold transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-50 ${
                    selected
                      ? 'border-fg bg-surface-3 text-fg'
                      : 'border-border-subtle bg-surface-1 text-fg-secondary hover:border-border-strong'
                  }`}
                  title={disabled ? `A market can have up to ${maxMarketTagsPerMarket} active tags.` : tag.description || tag.displayName}
                >
                  {selected && <Icon name='check' size={14} aria-hidden='true' />}
                  <span className='truncate'>{tag.displayName || tag.slug}{!tag.isActive ? ' (inactive)' : ''}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-caption text-warning">Create active tags in the Tags tab before assigning them to markets.</p>
        )}
        <button
          type="button"
          disabled={busyMarketId === key || !changed}
          onClick={() => saveMarketTags(market)}
          className="btn btn-sm btn-secondary justify-self-start"
        >
          Save tags
        </button>
      </div>
    );
  };

  const renderActions = (market: LifecycleRow) => {
    if (!tagEditingEnabled) {
      return null;
    }
    const key = reviewRowKey(market);

    return (
      <div className="grid min-w-0 gap-3">
        {renderTagEditor(market)}
        {status === 'proposed' && (
          <>
            <button
              type="button"
              disabled={busyMarketId === key}
              onClick={() => approveMarket(market)}
              className="btn btn-yes"
            >
              {market.isMarketGroup ? 'Approve group' : 'Approve'}
            </button>
            <textarea
              value={rejectionReasons[key] || ''}
              onChange={(event) => setRejectionReasons((current) => ({
                ...current,
                [key]: event.target.value,
              }))}
              rows={3}
              placeholder="Reason for rejection"
              aria-label={`Reason for rejecting ${market.questionTitle || 'this market'}`}
              className="input"
            />
            <button
              type="button"
              disabled={busyMarketId === key || !(rejectionReasons[key] || '').trim()}
              onClick={() => rejectMarket(market)}
              className="btn btn-danger"
            >
              {market.isMarketGroup ? 'Reject group and refund' : 'Reject and refund'}
            </button>
          </>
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
      {error && (
        <div role="alert" className="rounded-md border border-no/40 bg-no-subtle px-3 py-2.5 text-body-sm text-fg">
          {error}
        </div>
      )}
      {successMessage && (
        <div role="status" className="rounded-md border border-yes/40 bg-yes-subtle px-3 py-2.5 text-body-sm text-fg">
          {successMessage}
        </div>
      )}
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
