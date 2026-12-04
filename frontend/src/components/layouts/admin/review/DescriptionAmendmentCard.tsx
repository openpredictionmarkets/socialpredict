import MarkdownLite from '../../../markdown/MarkdownLite';
import type { AdminMarketDescriptionAmendment } from '../../../../api/types';

interface DescriptionAmendmentCardProps {
  amendment: AdminMarketDescriptionAmendment;
  status: string;
  canReview: boolean;
  reason: string;
  busy: boolean;
  onReasonChange: (reason: string) => void;
  onReview: (nextStatus: string) => void;
}

export const DescriptionAmendmentCard = ({ amendment, status, canReview, reason, busy, onReasonChange, onReview }: DescriptionAmendmentCardProps) => {
  const childAmendments = amendment.isMarketGroupAmendment
    ? amendment.childAmendments || []
    : [amendment];
  const marketTitle = amendment.marketTitle || `Market #${amendment.marketId}`;
  const previousAmendments = Array.isArray(amendment.previousApprovedAmendments)
    ? amendment.previousApprovedAmendments
    : [];
  const primaryMarketID = childAmendments[0]?.marketId || amendment.marketId;
  return (
    <article className="panel panel-pad grid min-w-0 gap-4">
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
            onChange={(event) => onReasonChange(event.target.value)}
            rows={3}
            placeholder="Decision reason required"
            className="input"
          />
          <button
            type="button"
            disabled={busy || !reason.trim()}
            onClick={() => onReview('approved')}
            className="btn btn-yes"
          >
            {amendment.isMarketGroupAmendment ? 'Approve group' : 'Approve'}
          </button>
          <button
            type="button"
            disabled={busy || !reason.trim()}
            onClick={() => onReview('rejected')}
            className="btn btn-danger"
          >
            {amendment.isMarketGroupAmendment ? 'Reject group' : 'Reject'}
          </button>
        </div>
      )}
    </article>
  );
};
