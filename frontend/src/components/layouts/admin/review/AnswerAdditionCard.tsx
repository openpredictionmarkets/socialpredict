import type { AdminMarketGroupAnswerAddition, MarketGroupReview } from '../../../../api/types';

interface AnswerAdditionCardProps {
  addition: AdminMarketGroupAnswerAddition;
  canReview: boolean;
  reason: string;
  busy: boolean;
  onReasonChange: (reason: string) => void;
  onReview: (nextStatus: string) => void;
}

export const AnswerAdditionCard = ({ addition, canReview, reason, busy, onReasonChange, onReview }: AnswerAdditionCardProps) => {
  const group: Partial<MarketGroupReview> = addition.marketGroup || {};
  const marketHref = addition.marketId
    ? `/markets/${addition.marketId}`
    : (group.id ? `/markets/group/${group.id}` : '#');
  return (
    <article className="panel panel-pad grid min-w-0 gap-4">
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
            onChange={(event) => onReasonChange(event.target.value)}
            rows={3}
            placeholder="Decision reason required for rejection"
            className="input"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => onReview('approved')}
            className="btn btn-yes"
          >
            Approve Answer
          </button>
          <button
            type="button"
            disabled={busy || !reason.trim()}
            onClick={() => onReview('rejected')}
            className="btn btn-danger"
          >
            Reject
          </button>
        </div>
      )}
    </article>
  );
};
