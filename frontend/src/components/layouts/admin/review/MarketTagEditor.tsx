import Icon from '../../../ui/Icon';
import { marketTagSlugs, maxMarketTagsPerMarket, reviewMarketTagTargetIds, sameTagSlugs } from './marketTags';
import type { LifecycleRow } from '../../profile/MarketLifecycleTable';
import type { AdminMarketTag } from '../../../../api/types';

interface MarketTagEditorProps {
  market: LifecycleRow;
  activeTags: AdminMarketTag[];
  selectedSlugs: string[];
  busy: boolean;
  onToggle: (slug: string) => void;
  onSave: () => void;
}

export const MarketTagEditor = ({ market, activeTags, selectedSlugs, busy, onToggle, onSave }: MarketTagEditorProps) => {
  const activeBySlug = new Map(activeTags.map((tag) => [tag.slug, tag]));
  const tagChoices = [
    ...activeTags,
    ...(market.tags || []).filter((tag) => tag.slug && !activeBySlug.has(tag.slug)),
  ];
  const originalSlugs = marketTagSlugs(market);
  const changed = !sameTagSlugs(selectedSlugs, originalSlugs);
  const atLimit = selectedSlugs.length >= maxMarketTagsPerMarket;
  const targetCount = reviewMarketTagTargetIds(market).length;

  return (
    <div className="grid gap-2 rounded-md bg-surface-2 p-3">
      <div>
        <div className="text-body-sm font-medium text-fg">
          Admin tag adjustment
        </div>
        <p className="mt-0.5 text-caption text-fg-muted">
          {market.isMarketGroup
            ? `Add or remove active tags across all ${targetCount || 'grouped'} answer markets.`
            : 'Add or remove active tags before or after publication.'}
        </p>
      </div>
      {tagChoices.length ? (
        <div className="flex flex-wrap gap-1.5">
          {tagChoices.map((tag) => {
            const selected = selectedSlugs.includes(tag.slug);
            const disabled = !selected && (atLimit || !tag.isActive);
            return (
              <button
                key={tag.slug}
                type="button"
                disabled={disabled || busy}
                onClick={() => onToggle(tag.slug)}
                aria-pressed={selected}
                className={`inline-flex h-8 max-w-full items-center gap-1 rounded-sm border px-2.5 text-caption font-semibold transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-50 ${
                  selected
                    ? 'border-fg bg-surface-3 text-fg'
                    : 'border-border-subtle bg-surface-1 text-fg-secondary hover:border-border-strong'
                }`}
                title={disabled ? `A market can have up to ${maxMarketTagsPerMarket} active tags.` : tag.description || tag.displayName}
              >
                {selected && <Icon name='check' size={14} aria-hidden='true' />}
                <span className='truncate'>{tag.displayName || tag.slug}{!tag.isActive ? ' (inactive)' : ''}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-caption text-warning">Create active tags in the Tags tab before assigning them to markets.</p>
      )}
      <button
        type="button"
        disabled={busy || !changed}
        onClick={onSave}
        className="btn btn-sm btn-secondary justify-self-start"
      >
        Save tags
      </button>
    </div>
  );
};
