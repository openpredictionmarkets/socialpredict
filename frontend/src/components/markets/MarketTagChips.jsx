import React from 'react';

const colorClasses = {
  sky: 'border-sky-500/40 bg-sky-950/40 text-sky-100',
  cyan: 'border-cyan-500/40 bg-cyan-950/40 text-cyan-100',
  teal: 'border-teal-500/40 bg-teal-950/40 text-teal-100',
  emerald: 'border-emerald-500/40 bg-emerald-950/40 text-emerald-100',
  lime: 'border-lime-500/40 bg-lime-950/40 text-lime-100',
  amber: 'border-amber-500/40 bg-amber-950/40 text-amber-100',
  orange: 'border-orange-500/40 bg-orange-950/40 text-orange-100',
  rose: 'border-rose-500/40 bg-rose-950/40 text-rose-100',
  violet: 'border-violet-500/40 bg-violet-950/40 text-violet-100',
  slate: 'border-border-subtle bg-surface-3 text-fg-secondary',
};

export const MARKET_TAG_COLOR_OPTIONS = [
  { key: 'slate', label: 'Slate' },
  { key: 'sky', label: 'Sky' },
  { key: 'cyan', label: 'Cyan' },
  { key: 'teal', label: 'Teal' },
  { key: 'emerald', label: 'Emerald' },
  { key: 'lime', label: 'Lime' },
  { key: 'amber', label: 'Amber' },
  { key: 'orange', label: 'Orange' },
  { key: 'rose', label: 'Rose' },
  { key: 'violet', label: 'Violet' },
];

export const marketTagChipClassFor = (tag) => {
  const key = String(tag?.colorKey || 'slate').toLowerCase();
  return colorClasses[key] || colorClasses.slate;
};

const MarketTagChips = ({ tags = [], className = '' }) => {
  const visibleTags = (tags || []).filter((tag) => tag?.slug || tag?.displayName);
  if (!visibleTags.length) {
    return null;
  }

  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`.trim()} aria-label="Market tags">
      {visibleTags.map((tag) => (
        <span
          key={tag.slug || tag.displayName}
          className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 text-micro font-semibold ${marketTagChipClassFor(tag)}`}
          title={tag.description || tag.displayName || tag.slug}
        >
          {tag.displayName || tag.slug}
        </span>
      ))}
    </div>
  );
};

export default MarketTagChips;
