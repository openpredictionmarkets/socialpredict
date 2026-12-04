import { useEffect, useState } from 'react';
import { useAuth } from '../../../../helpers/AuthContent';
import MarketLifecycleTable from '../../profile/MarketLifecycleTable';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import { reassignMarketGroupSteward, reassignMarketSteward } from '../../../../api/moderationApi';
import { listAdminLifecycleMarkets } from '../../../../api/lifecycleMarketsApi';
import { listAdminUsers } from '../../../../api/adminUsersApi';
import { ReviewPaginationControls, ReviewSearchBox } from './ReviewControls';
import { reviewPageSize, reviewRowKey } from './reviewUtils';
import type { LifecycleRow } from '../../profile/MarketLifecycleTable';
import type { AdminUser, LifecycleMarket, MarketGroupReview } from '../../../../api/types';

interface StewardForm {
  stewardUsername?: string;
  reason?: string;
}

const isActiveModerator = (user: AdminUser | null | undefined) => (
  user?.usertype === 'MODERATOR' && (user.moderatorStatus || 'active') === 'active'
);

export const MarketStewardshipQueue = () => {
  const { token } = useAuth();
  const [markets, setMarkets] = useState<LifecycleMarket[]>([]);
  const [moderators, setModerators] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [moderatorsLoading, setModeratorsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busyMarketId, setBusyMarketId] = useState<string | null>(null);
  const [stewardForms, setStewardForms] = useState<Record<string, StewardForm>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalMarkets, setTotalMarkets] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [searchQuery]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let ignore = false;

    const loadModerators = async () => {
      setModeratorsLoading(true);
      try {
        const usersResult = await listAdminUsers({ token, limit: 250 });
        if (!ignore) {
          setModerators((usersResult.users || []).filter(isActiveModerator));
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Unable to load active moderators.');
        }
      } finally {
        if (!ignore) {
          setModeratorsLoading(false);
        }
      }
    };

    loadModerators();

    return () => {
      ignore = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let ignore = false;
    const timeoutId = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const result = await listAdminLifecycleMarkets({
          token,
          status: 'all',
          query: searchQuery,
          limit: reviewPageSize,
          offset: page * reviewPageSize,
        });

        if (!ignore) {
          setMarkets(result.markets || []);
          setTotalMarkets(Number(result.total || 0));
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Unable to load stewardship markets.');
          setMarkets([]);
          setTotalMarkets(0);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      ignore = true;
      window.clearTimeout(timeoutId);
    };
  }, [token, searchQuery, page]);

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

  const updateMarketInQueues = (updatedMarket: LifecycleMarket | MarketGroupReview, originalMarket: LifecycleRow) => {
    if (originalMarket?.isMarketGroup) {
      const groupID = originalMarket.marketGroup?.id || updatedMarket.id;
      setMarkets((current) => current.map((market) => (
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
      )));
      return;
    }

    setMarkets((current) => current.map((market) => (
      market.id === updatedMarket.id ? { ...market, ...updatedMarket } : market
    )));
  };

  const reassignSteward = async (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    const form = stewardFormFor(market);
    setBusyMarketId(key);
    setError('');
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
      setError((err as Error).message || 'Unable to reassign market steward.');
    } finally {
      setBusyMarketId(null);
    }
  };

  const renderStewardshipActions = (market: LifecycleRow) => {
    const key = reviewRowKey(market);
    const form = stewardFormFor(market);
    const currentSteward = market.stewardUsername || market.creatorUsername || '';
    const selectedSteward = String(form.stewardUsername || '').trim();
    const reason = String(form.reason || '').trim();
    const canSubmit = selectedSteward && reason && selectedSteward !== currentSteward;
    const stewardListId = `steward-options-${key}`;

    return (
      <div className="grid min-w-0 gap-3">
        <label className="grid gap-1.5">
          <span className="text-body-sm font-medium text-fg">New steward</span>
          <input
            list={stewardListId}
            value={form.stewardUsername}
            onChange={(event) => updateStewardForm(key, { stewardUsername: event.target.value })}
            placeholder="Search active moderators by username"
            className="input"
          />
          <datalist id={stewardListId}>
            {moderators.map((moderator) => (
              <option
                key={moderator.username}
                value={moderator.username}
                label={moderator.displayName || moderator.username}
              />
            ))}
          </datalist>
        </label>
        <textarea
          value={form.reason}
          onChange={(event) => updateStewardForm(key, { reason: event.target.value })}
          rows={3}
          placeholder="Reason for stewardship reassignment"
          className="input"
        />
        <button
          type="button"
          disabled={busyMarketId === key || !canSubmit}
          onClick={() => reassignSteward(market)}
          className="btn btn-secondary"
        >
          Reassign steward
        </button>
        {selectedSteward === currentSteward && (
          <p className="text-caption text-fg-muted">Choose a different active moderator to enable reassignment.</p>
        )}
      </div>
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
