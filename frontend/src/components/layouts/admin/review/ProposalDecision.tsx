import type { LifecycleRow } from '../../profile/MarketLifecycleTable';

interface ProposalDecisionProps {
  market: LifecycleRow;
  busy: boolean;
  reason: string;
  onReasonChange: (reason: string) => void;
  onApprove: () => void;
  onReject: () => void;
}

export const ProposalDecision = ({ market, busy, reason, onReasonChange, onApprove, onReject }: ProposalDecisionProps) => (
  <>
    <button
      type="button"
      disabled={busy}
      onClick={onApprove}
      className="btn btn-yes"
    >
      {market.isMarketGroup ? 'Approve group' : 'Approve'}
    </button>
    <textarea
      value={reason}
      onChange={(event) => onReasonChange(event.target.value)}
      rows={3}
      placeholder="Reason for rejection"
      aria-label={`Reason for rejecting ${market.questionTitle || 'this market'}`}
      className="input"
    />
    <button
      type="button"
      disabled={busy || !reason.trim()}
      onClick={onReject}
      className="btn btn-danger"
    >
      {market.isMarketGroup ? 'Reject group and refund' : 'Reject and refund'}
    </button>
  </>
);
