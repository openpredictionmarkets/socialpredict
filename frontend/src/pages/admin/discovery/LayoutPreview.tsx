import { Pill } from './EditorKit';
import type { LayoutMode, PageState } from './layoutModel';

export const LayoutPreview = ({ mode, state }: { mode: LayoutMode; state: PageState }) => {
  const hasCuratedBlocks = state.featuredTopicsEnabled || state.featuredMarketsEnabled;
  const recommendationLimit = hasCuratedBlocks
    ? state.curatedRecommendationLimit
    : state.defaultRecommendationLimit;

  return (
    <div className="panel panel-pad min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-caption text-fg-muted">Preview contract</p>
          <h4 className="mt-1 text-title-sm font-semibold text-fg wrap-anywhere">{state.title}</h4>
          {state.description && <p className="mt-1 text-body-sm text-fg-secondary">{state.description}</p>}
        </div>
        <Pill>{mode.route}</Pill>
      </div>

      <div className="mt-5 space-y-3">
        <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
          <div className="text-body-sm font-semibold text-fg">1. Search first</div>
          <div className="mt-1 text-caption text-fg-muted">
            {state.searchScope === 'tag' ? 'Search defaults to the page tag.' : 'Search defaults to all public markets.'}
          </div>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
          <div className="text-body-sm font-semibold text-fg">2. Recommendations</div>
          <div className="mt-1 text-caption text-fg-muted">
            Show {recommendationLimit} fallback markets when CMS content is {hasCuratedBlocks ? 'present' : 'empty'}.
          </div>
        </div>
        {state.featuredTopicsEnabled && (
          <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
            <div className="text-body-sm font-semibold text-fg">Topic pins</div>
            <div className="mt-1 text-caption text-fg-muted">{state.pins.filter((pin) => pin.pinType === 'discovery_page').length} page pins configured.</div>
          </div>
        )}
        {state.featuredMarketsEnabled && (
          <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
            <div className="text-body-sm font-semibold text-fg">Market pins</div>
            <div className="mt-1 text-caption text-fg-muted">{state.pins.filter((pin) => pin.pinType === 'market').length} market pins configured.</div>
          </div>
        )}
      </div>
    </div>
  );
};
