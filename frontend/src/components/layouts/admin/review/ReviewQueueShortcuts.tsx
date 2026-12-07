import type { ReactNode } from 'react';
import type { PendingAdminReviewCounts } from '../../../../api/adminReviewCountsApi';

interface ReviewShortcutCardProps {
  eyebrow: ReactNode;
  title: ReactNode;
  description: ReactNode;
  count: number | null;
  active: boolean;
  onClick: () => void;
}

const ReviewShortcutCard = ({ eyebrow, title, description, count, active, onClick }: ReviewShortcutCardProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`grid gap-1 rounded-md border p-3 text-left transition-colors duration-fast ${
      active
        ? 'border-fg bg-surface-2'
        : 'border-border-subtle bg-surface-1 hover:border-border-strong'
    }`}
  >
    <div className="flex items-start justify-between gap-3">
      <span className="text-caption text-fg-muted">{eyebrow}</span>
      {count !== null && count !== undefined ? (
        <span className={`${count > 0 ? 'chip chip-accent' : 'chip chip-neutral'} tabular`}>
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </div>
    <div className="text-body-sm font-semibold text-fg sm:text-body">{title}</div>
    <p className="hidden text-caption text-fg-secondary sm:block">{description}</p>
  </button>
);

export const ReviewQueueShortcuts = ({ activeTab, counts, onSelect }: { activeTab: string; counts: PendingAdminReviewCounts; onSelect: (tab: string) => void }) => {
  const cards = [
    {
      tab: 'Pending Review',
      eyebrow: 'Market queue',
      title: 'Pending markets',
      description: 'Approve, reject, and tag proposed binary or grouped markets.',
      count: counts.pendingMarkets,
    },
    {
      tab: 'Description Amendments',
      eyebrow: 'Contract changes',
      title: 'Pending amendments',
      description: 'Review append-only market description changes before publication.',
      count: counts.pendingAmendments,
    },
    {
      tab: 'Answer Additions',
      eyebrow: 'Grouped markets',
      title: 'Pending answer options',
      description: 'Review added answer options for multiple-choice binary markets.',
      count: counts.pendingAnswers,
    },
    {
      tab: 'Stewardship',
      eyebrow: 'Operations',
      title: 'Stewardship',
      description: 'Reassign operational responsibility when markets need a new steward.',
      count: null,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
      {cards.map((card) => (
        <ReviewShortcutCard
          key={card.tab}
          {...card}
          active={activeTab === card.tab}
          onClick={() => onSelect(card.tab)}
        />
      ))}
    </div>
  );
};
