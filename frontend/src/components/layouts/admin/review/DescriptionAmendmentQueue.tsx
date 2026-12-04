import { useEffect, useState } from 'react';
import { useAuth } from '../../../../helpers/AuthContent';
import SiteTabs from '../../../tabs/SiteTabs';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import MarkdownLite from '../../../markdown/MarkdownLite';
import { listAdminMarketDescriptionAmendments, reviewGroupedMarketDescriptionAmendments, reviewMarketDescriptionAmendment } from '../../../../api/marketDescriptionAmendmentsApi';
import { GovernanceAutoApprovalSetting } from './GovernanceAutoApprovalSetting';
import { ReviewPaginationControls, ReviewSearchBox } from './ReviewControls';
import { reviewPageSize, withAdminReviewRateLimitRetry } from './reviewUtils';
import type { AdminMarketDescriptionAmendment } from '../../../../api/types';

const amendmentReviewTabs = [
  { label: 'Pending Amendments', status: 'pending' },
  { label: 'Approved Amendments', status: 'approved' },
  { label: 'Rejected Amendments', status: 'rejected' },
];

// Group amendments always carry their group link.
const amendmentRowKey = (amendment: AdminMarketDescriptionAmendment) => (
  amendment?.rowKey || (amendment?.isMarketGroupAmendment
    ? `group:${amendment.marketGroup!.id}:${amendment.body}:${amendment.createdBy}:${amendment.submitReason || ''}:${amendment.status}`
    : `amendment:${amendment.id}`)
);

const DescriptionAmendmentStatusQueue = ({ status }: { status: string }) => {
  const { token } = useAuth();
  const [amendments, setAmendments] = useState<AdminMarketDescriptionAmendment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busyAmendmentId, setBusyAmendmentId] = useState<string | null>(null);
  const [reasonById, setReasonById] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalAmendments, setTotalAmendments] = useState(0);
  const canReview = status === 'pending';

  const loadAmendments = async ({ query = searchQuery, pageNumber = page }: { query?: string; pageNumber?: number } = {}) => {
    setLoading(true);
    setError('');
    try {
      const data = await withAdminReviewRateLimitRetry(() => listAdminMarketDescriptionAmendments({
        token,
        status,
        query,
        limit: reviewPageSize,
        offset: pageNumber * reviewPageSize,
      }));
      setAmendments(data.amendments || []);
      setTotalAmendments(Number(data.total || 0));
    } catch (err) {
      setError((err as Error).message || 'Unable to load description amendments.');
      setAmendments([]);
      setTotalAmendments(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    const timeoutId = window.setTimeout(() => {
      loadAmendments({ query: searchQuery, pageNumber: page });
    }, 300);
    return () => {
      window.clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, status, searchQuery, page]);

  useEffect(() => {
    setPage(0);
  }, [status, searchQuery]);

  const setReason = (amendmentKey: string, reason: string) => {
    setReasonById((current) => ({
      ...current,
      [amendmentKey]: reason,
    }));
  };

  const reviewAmendment = async (amendment: AdminMarketDescriptionAmendment, nextStatus: string) => {
    const key = amendmentRowKey(amendment);
    const reason = String(reasonById[key] || '').trim();
    const childAmendments = amendment.isMarketGroupAmendment
      ? amendment.childAmendments || []
      : [amendment];
    setBusyAmendmentId(key);
    setError('');
    setSuccessMessage('');
    try {
      if (amendment.isMarketGroupAmendment) {
        await reviewGroupedMarketDescriptionAmendments({
          token,
          amendmentIds: childAmendments.map((child) => child.id),
          status: nextStatus,
          reason,
        });
      } else {
        await reviewMarketDescriptionAmendment({
          token,
          amendmentId: amendment.id,
          status: nextStatus,
          reason,
        });
      }
      setReason(key, '');
      setSuccessMessage(`${amendment.isMarketGroupAmendment ? 'Grouped amendment' : `Amendment v${amendment.version}`} ${nextStatus}.`);
      await loadAmendments({ query: searchQuery, pageNumber: page });
    } catch (err) {
      setError((err as Error).message || 'Unable to review description amendment.');
    } finally {
      setBusyAmendmentId(null);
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
        id={`description-amendment-search-${status}`}
        label="Search amendments"
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search market title, description, amendment text, submitter, or reason"
        loading={loading}
      />
      <ReviewPaginationControls
        page={page}
        visibleCount={amendments.length}
        totalCount={totalAmendments}
        hasPrevious={page > 0}
        hasNext={(page + 1) * reviewPageSize < totalAmendments}
        onPrevious={() => setPage((current) => Math.max(0, current - 1))}
        onNext={() => setPage((current) => current + 1)}
        loading={loading}
      />
      {totalAmendments === 0 && (
        <div className="rounded-md border border-dashed border-border-strong p-6 text-center text-body-sm text-fg-muted">
          No {status} description amendments found.
        </div>
      )}
      {amendments.map((amendment) => {
        const key = amendmentRowKey(amendment);
        const childAmendments = amendment.isMarketGroupAmendment
          ? amendment.childAmendments || []
          : [amendment];
        const reason = reasonById[key] || '';
        const marketTitle = amendment.marketTitle || `Market #${amendment.marketId}`;
        const previousAmendments = Array.isArray(amendment.previousApprovedAmendments)
          ? amendment.previousApprovedAmendments
          : [];
        const primaryMarketID = childAmendments[0]?.marketId || amendment.marketId;
        return (
          <article key={key} className="panel panel-pad grid min-w-0 gap-4">
            <div className="grid grid-cols-1 gap-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted">
                <span className="chip chip-neutral">
                  {// Group amendments always carry their group link.
                  amendment.isMarketGroupAmendment ? `Group #${amendment.marketGroup!.id}` : `Market #${amendment.marketId}`}
                </span>
                <span className="chip chip-warning">
                  {amendment.isMarketGroupAmendment ? 'Grouped amendment' : `Amendment ${amendment.version}`}
                </span>
                <span>Submitted by @{amendment.createdBy}</span>
                <span>{amendment.createdAt ? new Date(amendment.createdAt).toLocaleString() : ''}</span>
              </div>
              <a
                href={`/markets/${primaryMarketID}`}
                className="text-body font-semibold text-fg underline-offset-2 wrap-anywhere hover:underline"
              >
                {marketTitle}
              </a>
              {amendment.isMarketGroupAmendment && (
                <div className="flex flex-wrap gap-2">
                  {childAmendments.map((child) => (
                    <span key={child.id} className="chip chip-neutral font-medium">
                      {child.marketGroup?.answerLabel || `Market #${child.marketId}`} · Amendment {child.version}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {amendment.submitReason && (
              <div className="rounded-md bg-surface-2 px-3 py-2.5 text-body-sm text-fg-secondary">
                <span className="font-semibold text-fg">Submit reason:</span> {amendment.submitReason}
              </div>
            )}
            <div className="grid gap-3 rounded-md bg-surface-2 p-3">
              <div>
                <p className="mb-1 text-caption text-fg-muted">Description</p>
                <p className="whitespace-pre-wrap text-body-sm leading-6 text-fg-secondary wrap-anywhere">
                  {amendment.marketDescription || 'No market description was returned.'}
                </p>
              </div>
              {previousAmendments.length > 0 && (
                <div className="grid grid-cols-1 gap-2">
                  {previousAmendments.map((previous) => (
                    <article key={previous.id || previous.version} className="rounded-2xl border border-border-subtle bg-surface-1 p-3">
                      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-caption text-fg-muted">
                        <span>Amendment {previous.version}</span>
                        <span>Approved by @{previous.approvedBy || 'admin'}</span>
                        {previous.approvedAt && <span>{new Date(previous.approvedAt).toLocaleString()}</span>}
                      </div>
                      <MarkdownLite>{previous.body}</MarkdownLite>
                    </article>
                  ))}
                </div>
              )}
            </div>
            <div className="rounded-md bg-surface-2 p-3">
              <p className="mb-1 text-caption font-medium text-fg-secondary">
                Proposed amendment {amendment.version}
              </p>
              <MarkdownLite>{amendment.body}</MarkdownLite>
            </div>
            {status === 'rejected' && amendment.rejectionReason && (
              <div className="rounded-md border border-no/40 bg-no-subtle px-3 py-2.5 text-body-sm text-fg">
                Rejection reason: {amendment.rejectionReason}
              </div>
            )}
            {canReview && (
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr),auto,auto] md:items-start">
                <textarea
                  value={reason}
                  onChange={(event) => setReason(key, event.target.value)}
                  rows={3}
                  placeholder="Decision reason required"
                  className="input"
                />
                <button
                  type="button"
                  disabled={busyAmendmentId === key || !reason.trim()}
                  onClick={() => reviewAmendment(amendment, 'approved')}
                  className="btn btn-yes"
                >
                  {amendment.isMarketGroupAmendment ? 'Approve group' : 'Approve'}
                </button>
                <button
                  type="button"
                  disabled={busyAmendmentId === key || !reason.trim()}
                  onClick={() => reviewAmendment(amendment, 'rejected')}
                  className="btn btn-danger"
                >
                  {amendment.isMarketGroupAmendment ? 'Reject group' : 'Reject'}
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};

export const DescriptionAmendmentQueue = () => {
  const tabsData = amendmentReviewTabs.map((tab) => ({
    label: tab.label,
    content: <DescriptionAmendmentStatusQueue status={tab.status} />,
  }));

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="rounded-md border border-info/40 bg-info-subtle px-3 py-2.5 text-body-sm text-fg">
        Description amendments are append-only contract clarifications. Approving one makes it visible on the public market page.
      </div>
      <GovernanceAutoApprovalSetting
        settingKey="autoApproveDescriptionAmendments"
        title="Auto-approve new amendments"
        description="When enabled, newly proposed steward amendments are immediately accepted."
        savedMessage="Amendment auto-approval setting saved."
      />
      <SiteTabs tabs={tabsData} defaultTab="Pending Amendments" />
    </div>
  );
};
