import { useEffect, useState } from 'react';
import { useAuth } from '../../../../helpers/AuthContent';
import SiteTabs from '../../../tabs/SiteTabs';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import { listAdminMarketDescriptionAmendments, reviewGroupedMarketDescriptionAmendments, reviewMarketDescriptionAmendment } from '../../../../api/marketDescriptionAmendmentsApi';
import { DescriptionAmendmentCard } from './DescriptionAmendmentCard';
import { GovernanceAutoApprovalSetting } from './GovernanceAutoApprovalSetting';
import { ReviewNotices, ReviewPaginationControls, ReviewSearchBox } from './ReviewControls';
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
      <ReviewNotices error={error} success={successMessage} />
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
        return (
          <DescriptionAmendmentCard
            key={key}
            amendment={amendment}
            status={status}
            canReview={canReview}
            reason={reasonById[key] || ''}
            busy={busyAmendmentId === key}
            onReasonChange={(reason) => setReason(key, reason)}
            onReview={(nextStatus) => reviewAmendment(amendment, nextStatus)}
          />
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
