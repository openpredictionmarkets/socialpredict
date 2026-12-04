import Icon from '../../ui/Icon';
import { summarizeGroupedResolutions } from '../../../helpers/marketGroups';

export const GroupedResolutionAlert = ({ summary }: { summary: ReturnType<typeof summarizeGroupedResolutions> }) => {
  if (!summary?.isResolved) return null;
  const yesAnswers = Array.isArray(summary.yesAnswers) ? summary.yesAnswers : [];
  const tone = yesAnswers.length ? 'border-yes/40 bg-yes-subtle' : summary.naResolved ? 'border-border-subtle bg-surface-2' : 'border-no/40 bg-no-subtle';
  const headline = summary.naResolved
    ? 'Resolved N/A'
    : yesAnswers.length === 1
      ? `Resolved: ${yesAnswers[0]}`
      : yesAnswers.length > 1
        ? `Resolved Yes: ${yesAnswers.join(', ')}`
        : 'Resolved with no winning answer';
  return (
    <div role='status' className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${tone}`}>
      <Icon name='check' size={20} className={`mt-0.5 shrink-0 ${yesAnswers.length ? 'text-yes' : 'text-fg-muted'}`} />
      <div className='min-w-0'>
        <p className='text-body-sm font-semibold text-fg wrap-anywhere'>{headline}</p>
        <p className='text-body-sm text-fg-secondary'>
          {summary.naResolved ? 'Every answer was refunded.' : 'Trading has ended and positions have been paid out.'}
        </p>
      </div>
    </div>
  );
};
