import { Link } from 'react-router';
import { CHIP_CLASS } from '../../components/ui/Market';
import { ProfileAnswerOptionCard } from './ProfileAnswerOptionCard';
import { ProfileDescriptionAmendmentCard } from './ProfileDescriptionAmendmentCard';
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
            change.answerOptions.map((addition) => (
              <ProfileAnswerOptionCard
                key={addition.id}
                addition={addition}
                canReview={canReviewAnswerOptions}
                reason={reasonById[addition.id] || ''}
                busy={busyAdditionId === addition.id}
                onReasonChange={(reason) => onReasonChange(addition.id, reason)}
                onReview={(nextStatus) => onReviewAddition(addition, nextStatus)}
              />
            ))
          )}
        </section>
      )}
    </article>
  );
};
