import { useEffect, useState } from 'react';
import { useAuth } from '../../../../helpers/AuthContent';
import SiteTabs from '../../../tabs/SiteTabs';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import { listAdminMarketGroupAnswerAdditions, reviewMarketGroupAnswerAddition } from '../../../../api/moderationApi';
import { AnswerAdditionApprovalPolicySetting } from './AnswerAdditionApprovalPolicySetting';
import { ReviewPaginationControls, ReviewSearchBox } from './ReviewControls';
import { reviewPageSize, withAdminReviewRateLimitRetry } from './reviewUtils';
import type { AdminMarketGroupAnswerAddition, MarketGroupReview } from '../../../../api/types';

const answerAdditionReviewTabs = [
  { label: 'Pending Answers', status: 'pending' },
  { label: 'Approved Answers', status: 'approved' },
  { label: 'Rejected Answers', status: 'rejected' },
];

const MarketGroupAnswerAdditionStatusQueue = ({ status }: { status: string }) => {
  const { token } = useAuth();
  const [additions, setAdditions] = useState<AdminMarketGroupAnswerAddition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busyAdditionId, setBusyAdditionId] = useState<number | null>(null);
  const [reasonById, setReasonById] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalAdditions, setTotalAdditions] = useState(0);
  const canReview = status === 'pending';

  const loadAdditions = async ({ query = searchQuery, pageNumber = page }: { query?: string; pageNumber?: number } = {}) => {
    setLoading(true);
    setError('');
    try {
      const data = await withAdminReviewRateLimitRetry(() => listAdminMarketGroupAnswerAdditions({
        token,
        status,
        query,
        limit: reviewPageSize,
        offset: pageNumber * reviewPageSize,
      }));
      setAdditions(data.additions || []);
      setTotalAdditions(Number(data.total || 0));
    } catch (err) {
      setError((err as Error).message || 'Unable to load grouped answer additions.');
      setAdditions([]);
      setTotalAdditions(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    const timeoutId = window.setTimeout(() => {
      loadAdditions({ query: searchQuery, pageNumber: page });
    }, 300);
    return () => {
      window.clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, status, searchQuery, page]);

  useEffect(() => {
    setPage(0);
  }, [status, searchQuery]);

  const updateReason = (additionId: number, reason: string) => {
    setReasonById((current) => ({
      ...current,
      [additionId]: reason,
    }));
  };

  const reviewAddition = async (addition: AdminMarketGroupAnswerAddition, nextStatus: string) => {
    const reason = String(reasonById[addition.id] || '').trim();
    if (nextStatus === 'rejected' && !reason) {
      setError('A rejection reason is required.');
      return;
    }
    setBusyAdditionId(addition.id);
    setError('');
    setSuccessMessage('');
    try {
      await reviewMarketGroupAnswerAddition({
        token,
        additionId: addition.id,
        status: nextStatus,
        reason,
        confirm: nextStatus === 'approved',
      });
      updateReason(addition.id, '');
      setSuccessMessage(`Answer option "${addition.answerLabel}" ${nextStatus}.`);
      await loadAdditions({ query: searchQuery, pageNumber: page });
    } catch (err) {
      setError((err as Error).message || 'Unable to review grouped answer addition.');
    } finally {
      setBusyAdditionId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="grid grid-cols-1 gap-4">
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
        id={`answer-addition-search-${status}`}
        label="Search answer options"
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search group title, answer label, proposer, reviewer, or reason"
        loading={loading}
      />
      <ReviewPaginationControls
        page={page}
        visibleCount={additions.length}
        totalCount={totalAdditions}
        hasPrevious={page > 0}
        hasNext={(page + 1) * reviewPageSize < totalAdditions}
        onPrevious={() => setPage((current) => Math.max(0, current - 1))}
        onNext={() => setPage((current) => current + 1)}
        loading={loading}
      />
      {totalAdditions === 0 && (
        <div className="rounded-md border border-dashed border-border-strong p-6 text-center text-body-sm text-fg-muted">
          No {status} answer additions found.
        </div>
      )}
      {additions.map((addition) => {
        const group: Partial<MarketGroupReview> = addition.marketGroup || {};
        const marketHref = addition.marketId
          ? `/markets/${addition.marketId}`
          : (group.id ? `/markets/group/${group.id}` : '#');
        const reason = reasonById[addition.id] || '';
        return (
          <article key={addition.id} className="panel panel-pad grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted">
              <span className="chip chip-neutral">
                Group #{addition.groupId}
              </span>
              <span className="chip chip-warning">
                {addition.status}
              </span>
              <span>Proposed by <a href={`/user/${addition.proposedBy}`} className="font-medium text-fg-secondary hover:text-fg hover:underline">@{addition.proposedBy}</a></span>
              <span>{addition.createdAt ? new Date(addition.createdAt).toLocaleString() : ''}</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <a
                href={marketHref}
                className="text-body font-semibold text-fg underline-offset-2 wrap-anywhere hover:underline"
              >
                {group.questionTitle || addition.groupTitle || `Grouped market #${addition.groupId}`}
              </a>
              <div className="rounded-md bg-surface-2 p-3">
                <p className="text-caption text-fg-muted">Answer option</p>
                <p className="mt-0.5 text-title-sm font-semibold text-fg wrap-anywhere">{addition.answerLabel}</p>
                <p className="mt-1 text-caption text-fg-secondary tabular">Configured add-answer cost: {addition.additionCost} credits</p>
              </div>
            </div>
            {addition.status === 'rejected' && addition.rejectionReason && (
              <div className="rounded-md border border-no/40 bg-no-subtle px-3 py-2.5 text-body-sm text-fg">
                Rejection reason: {addition.rejectionReason}
              </div>
            )}
            {addition.status === 'approved' && (
              <div className="rounded-md border border-yes/40 bg-yes-subtle px-3 py-2.5 text-body-sm text-fg">
                Approved by @{addition.reviewedBy || 'admin'}{addition.reviewedAt ? ` at ${new Date(addition.reviewedAt).toLocaleString()}` : ''}.
              </div>
            )}
            {canReview && (
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr),auto,auto] md:items-start">
                <textarea
                  value={reason}
                  onChange={(event) => updateReason(addition.id, event.target.value)}
                  rows={3}
                  placeholder="Decision reason required for rejection"
                  className="input"
                />
                <button
                  type="button"
                  disabled={busyAdditionId === addition.id}
                  onClick={() => reviewAddition(addition, 'approved')}
                  className="btn btn-yes"
                >
                  Approve Answer
                </button>
                <button
                  type="button"
                  disabled={busyAdditionId === addition.id || !reason.trim()}
                  onClick={() => reviewAddition(addition, 'rejected')}
                  className="btn btn-danger"
                >
                  Reject
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};

export const MarketGroupAnswerAdditionQueue = () => {
  const tabsData = answerAdditionReviewTabs.map((tab) => ({
    label: tab.label,
    content: <MarketGroupAnswerAdditionStatusQueue status={tab.status} />,
  }));

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="rounded-md border border-info/40 bg-info-subtle px-3 py-2.5 text-body-sm text-fg">
        Added answers create new binary child markets without changing existing child market history.
      </div>
      <AnswerAdditionApprovalPolicySetting />
      <SiteTabs tabs={tabsData} defaultTab="Pending Answers" />
    </div>
  );
};
