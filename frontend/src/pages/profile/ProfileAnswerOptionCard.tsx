import { Link } from 'react-router';
import { CHIP_CLASS } from '../../components/ui/Market';
import { InlineAlert } from '../../components/trade/TradeFields';
import { REVIEW_CHIP, formatTimestamp, sentence } from './profileUtils';
import type { MarketGroupAnswerAddition } from '../../api/types';

interface ProfileAnswerOptionCardProps {
  addition: MarketGroupAnswerAddition;
  canReview: boolean;
  reason: string;
  busy: boolean;
  onReasonChange: (reason: string) => void;
  onReview: (nextStatus: string) => void;
}

export const ProfileAnswerOptionCard = ({ addition, canReview, reason, busy, onReasonChange, onReview }: ProfileAnswerOptionCardProps) => {
  const reasonId = `answer-reason-${addition.id}`;
  return (
    <article className='space-y-3 rounded-2xl border border-border-subtle p-4'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted'>
        <span className={REVIEW_CHIP[addition.status] || CHIP_CLASS.neutral}>{sentence(addition.status)}</span>
        <span>
          Proposed by{' '}
          <Link to={`/user/${addition.proposedBy}`} className='font-medium text-fg underline-offset-2 hover:underline'>
            @{addition.proposedBy}
          </Link>
        </span>
        <span>{formatTimestamp(addition.createdAt)}</span>
      </div>
      <div>
        <p className='text-title-sm font-semibold text-fg wrap-anywhere'>{addition.answerLabel}</p>
        <p className='text-caption text-fg-muted'>Costs {addition.additionCost} credits to add</p>
      </div>
      {addition.status === 'rejected' && addition.rejectionReason && <InlineAlert>Rejected: {addition.rejectionReason}</InlineAlert>}
      {addition.status === 'approved' && (
        <p className='text-body-sm text-fg-secondary'>
          Approved by @{addition.reviewedBy || 'reviewer'}
          {addition.reviewedAt ? `, ${formatTimestamp(addition.reviewedAt)}` : ''}.
        </p>
      )}
      {canReview && (
        <div className='space-y-3'>
          <div>
            <label htmlFor={reasonId} className='field-label'>
              Decision reason <span className='font-normal text-fg-muted'>(required to reject)</span>
            </label>
            <textarea id={reasonId} value={reason} onChange={(event) => onReasonChange(event.target.value)} rows={2} className='input' />
          </div>
          <div className='flex flex-wrap gap-2'>
            <button type='button' disabled={busy} onClick={() => onReview('approved')} className='btn btn-primary btn-sm'>
              Approve answer
            </button>
            <button
              type='button'
              disabled={busy || !reason.trim()}
              onClick={() => onReview('rejected')}
              className='btn btn-danger btn-sm'
            >
              Reject
            </button>
          </div>
        </div>
      )}
    </article>
  );
};
