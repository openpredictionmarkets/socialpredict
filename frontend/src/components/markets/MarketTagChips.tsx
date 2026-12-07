import React from 'react';
import { TOPIC_TILE_CLASS } from './topics';

export interface ChipTag {
  slug?: string;
  displayName?: string;
  description?: string;
  colorKey?: string;
}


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

export const marketTagChipClassFor = (tag: ChipTag | null | undefined) => {
  const key = String(tag?.colorKey || 'slate').toLowerCase();
  return TOPIC_TILE_CLASS[key] || TOPIC_TILE_CLASS.slate;
};

const MarketTagChips = ({ tags = [], className = '' }: { tags?: Array<ChipTag | null | undefined> | null; className?: string }) => {
  // The filter drops empty entries.
  const visibleTags = (tags || []).filter((tag) => tag?.slug || tag?.displayName) as ChipTag[];
  if (!visibleTags.length) {
    return null;
  }

  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`.trim()} aria-label="Market tags">
      {visibleTags.map((tag) => (
        <span
          key={tag.slug || tag.displayName}
          className={`inline-flex max-w-full items-center rounded-badge px-2 py-0.5 text-micro font-semibold ${marketTagChipClassFor(tag)}`}
          title={tag.description || tag.displayName || tag.slug}
        >
          <span className="truncate">{tag.displayName || tag.slug}</span>
        </span>
      ))}
    </div>
  );
};

export default MarketTagChips;
