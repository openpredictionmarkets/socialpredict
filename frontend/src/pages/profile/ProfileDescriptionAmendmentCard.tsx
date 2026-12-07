import MarkdownLite from '../../components/markdown/MarkdownLite';
import Icon from '../../components/ui/Icon';
import { CHIP_CLASS } from '../../components/ui/Market';
import { InlineAlert } from '../../components/trade/TradeFields';
import { amendmentNumber, isGroupedAmendment } from './marketChanges';
import { formatTimestamp } from './profileUtils';
import type { AmendmentRow } from './marketChanges';

export const ProfileDescriptionAmendmentCard = ({ amendment, status }: { amendment: AmendmentRow; status: string }) => {
  const previousAmendments = Array.isArray(amendment.previousApprovedAmendments) ? amendment.previousApprovedAmendments : [];
  const childAmendments = Array.isArray(amendment.childAmendments) ? amendment.childAmendments : [amendment];

  return (
    <article className='space-y-3 rounded-2xl border border-border-subtle p-4'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted'>
        <span className={CHIP_CLASS.neutral}>Amendment {amendmentNumber(amendment.version)}</span>
        <span>Submitted by @{amendment.createdBy}</span>
        <span>{formatTimestamp(amendment.createdAt)}</span>
      </div>
      {isGroupedAmendment(amendment) && (
        <ul className='flex flex-wrap gap-1.5' aria-label='Applies to'>
          {childAmendments.map((child) => (
            <li key={child.id} className='chip chip-neutral max-w-full'>
              <span className='truncate'>{child.marketGroup?.answerLabel || `Market #${child.marketId}`}</span>
            </li>
          ))}
        </ul>
      )}
      <div className='rounded-md border-l-2 border-accent bg-surface-2 px-3 py-2'>
        <p className='mb-1 text-caption font-medium text-fg-secondary'>Proposed text</p>
        <MarkdownLite>{amendment.body}</MarkdownLite>
      </div>
      {amendment.submitReason && (
        <p className='text-body-sm text-fg-secondary'>
          <span className='font-medium text-fg'>Reason:</span> {amendment.submitReason}
        </p>
      )}
      {status === 'rejected' && amendment.rejectionReason && <InlineAlert>Rejected: {amendment.rejectionReason}</InlineAlert>}
      <details className='group'>
        <summary className='link inline-flex cursor-pointer list-none items-center gap-1 text-caption [&::-webkit-details-marker]:hidden'>
          <Icon name='chevronDown' size={14} className='transition-transform group-open:rotate-180' />
          Current description{previousAmendments.length > 0 ? ` and ${previousAmendments.length} earlier amendment${previousAmendments.length === 1 ? '' : 's'}` : ''}
        </summary>
        <div className='mt-2 space-y-2'>
          <p className='whitespace-pre-wrap text-body-sm text-fg-secondary wrap-anywhere'>{amendment.marketDescription || 'No market description was returned.'}</p>
          {previousAmendments.map((previous) => (
            <div key={previous.id || previous.version} className='rounded-md bg-surface-2 px-3 py-2'>
              <p className='mb-1 text-caption text-fg-muted'>
                Amendment {amendmentNumber(previous.version)} · approved by @{previous.approvedBy || 'admin'}
                {previous.approvedAt ? `, ${formatTimestamp(previous.approvedAt)}` : ''}
              </p>
              <MarkdownLite>{previous.body}</MarkdownLite>
            </div>
          ))}
        </div>
      </details>
    </article>
  );
};
