import { Link } from 'react-router';
import { CHIP_CLASS } from '../../components/ui/Market';
import { InlineAlert } from '../../components/trade/TradeFields';
import { ProfileDescriptionAmendmentCard } from './ProfileDescriptionAmendmentCard';
import { REVIEW_CHIP, formatTimestamp, sentence } from './profileUtils';
import { amendmentRowKey } from './marketChanges';
import type { MarketGroupAnswerAddition } from '../../api/types';
import type { MarketChange } from './marketChanges';

interface ProfileMarketChangeCardProps {
  change: MarketChange;
  status: string;
  reasonById: Record<number, string>;
  busyAdditionId: number | null;
  onReasonChange: (additionId: number, reason: string) => void;
  onReviewAddition: (addition: MarketGroupAnswerAddition, nextStatus: string) => void;
}

export const ProfileMarketChangeCard = ({
  change,
  status,
  reasonById,
  busyAdditionId,
  onReasonChange,
  onReviewAddition,
}: ProfileMarketChangeCardProps) => {
  const isGrouped = change.marketType === 'grouped';
  const canReviewAnswerOptions = isGrouped && status === 'pending';

  return (
    <article className='panel space-y-5 p-4 sm:p-5'>
      <header className='space-y-1.5'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className={CHIP_CLASS.neutral}>{isGrouped ? 'Grouped market' : 'Binary market'}</span>
          <span className='font-mono text-caption text-fg-muted'>{isGrouped ? `Group ${change.groupId}` : `#${change.marketId}`}</span>
        </div>
        <h3 className='text-title-sm font-semibold text-fg wrap-anywhere'>
          <Link to={change.href} className='rounded-sm underline-offset-2 hover:underline'>
            {change.title}
          </Link>
        </h3>
      </header>

      <section className='space-y-3'>
        <h4 className='flex items-baseline gap-2 text-body-sm font-semibold text-fg'>
          Description amendments <span className='text-caption font-normal text-fg-muted tabular'>{change.amendments.length}</span>
        </h4>
        {change.amendments.length === 0 ? (
          <p className='text-body-sm text-fg-muted'>No {status} description amendments for this market.</p>
        ) : (
          change.amendments.map((amendment) => <ProfileDescriptionAmendmentCard key={amendmentRowKey(amendment)} amendment={amendment} status={status} />)
        )}
      </section>

      {isGrouped && (
        <section className='space-y-3'>
          <h4 className='flex items-baseline gap-2 text-body-sm font-semibold text-fg'>
            Answer options <span className='text-caption font-normal text-fg-muted tabular'>{change.answerOptions.length}</span>
          </h4>
          {change.answerOptions.length === 0 ? (
            <p className='text-body-sm text-fg-muted'>No {status} answer options for this grouped market.</p>
          ) : (
            change.answerOptions.map((addition) => {
              const reason = reasonById[addition.id] || '';
              const reasonId = `answer-reason-${addition.id}`;
              return (
                <article key={addition.id} className='space-y-3 rounded-2xl border border-border-subtle p-4'>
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
                  {canReviewAnswerOptions && (
                    <div className='space-y-3'>
                      <div>
                        <label htmlFor={reasonId} className='field-label'>
                          Decision reason <span className='font-normal text-fg-muted'>(required to reject)</span>
                        </label>
                        <textarea id={reasonId} value={reason} onChange={(event) => onReasonChange(addition.id, event.target.value)} rows={2} className='input' />
                      </div>
                      <div className='flex flex-wrap gap-2'>
                        <button type='button' disabled={busyAdditionId === addition.id} onClick={() => onReviewAddition(addition, 'approved')} className='btn btn-primary btn-sm'>
                          Approve answer
                        </button>
                        <button
                          type='button'
                          disabled={busyAdditionId === addition.id || !reason.trim()}
                          onClick={() => onReviewAddition(addition, 'rejected')}
                          className='btn btn-danger btn-sm'
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}
    </article>
  );
};
