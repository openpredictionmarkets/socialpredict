import { useState } from 'react';
import { Field, textInputClass } from './EditorKit';
import { marketOverviewDescriptor, marketOverviewId, marketOverviewTitle } from './pinOverview';
import { usePinSearch, useSelectedPinMarket } from './usePinSearch';
import type { EditorPin } from './layoutModel';

export const MarketPinSearch = ({ pin, onSelect, tagSlug = '' }: { pin: EditorPin; onSelect: (marketId: number) => void; tagSlug?: string }) => {
  const [query, setQuery] = useState('');
  const marketId = Number(pin.marketId);
  const selected = useSelectedPinMarket(marketId);
  // A picked result names itself while its details load.
  const [picked, setPicked] = useState<{ id: number; descriptor: string } | null>(null);
  const { selectedTitle, loadingSelectedTitle } = selected;
  const selectedDescriptor = loadingSelectedTitle && picked?.id === marketId ? picked.descriptor : selected.selectedDescriptor;
  const { results, searching, searchError } = usePinSearch(query, tagSlug);

  return (
    <div className="grid gap-3">
      <div className='rounded-md bg-surface-2 p-3'>
        <div className='text-caption text-fg-muted'>Selected market</div>
        {Number(pin.marketId) > 0 ? (
          <>
            <div className="mt-1 text-body-sm font-semibold text-fg wrap-anywhere">
              {loadingSelectedTitle ? 'Loading selected market...' : selectedTitle || `Market #${pin.marketId}`}
            </div>
            <div className="mt-1 text-caption text-fg-muted">{selectedDescriptor || `Market #${pin.marketId}`}</div>
          </>
        ) : (
          <div className="mt-1 text-body-sm text-fg-secondary">No market selected yet.</div>
        )}
      </div>
      <Field label="Search active markets">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={tagSlug ? `Search active ${tagSlug} markets...` : 'Type at least 2 characters...'}
          className={textInputClass}
        />
      </Field>
      {searching && <p className="text-caption text-fg-muted">Searching active markets...</p>}
      {searchError && <p className="field-error">{searchError}</p>}
      {results.length > 0 && (
        <div className="grid gap-2">
          {results.map((overview) => {
            const id = marketOverviewId(overview);
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setPicked({ id, descriptor: marketOverviewDescriptor(overview) });
                  onSelect(id);
                  setQuery('');
                }}
                aria-pressed={Number(pin.marketId) === Number(id)}
                className={`rounded-md border px-3 py-2 text-left text-body-sm transition-colors duration-fast ${
                  Number(pin.marketId) === Number(id)
                    ? 'border-fg bg-surface-2 text-fg'
                    : 'border-border-subtle bg-surface-1 text-fg-secondary hover:border-border-strong hover:text-fg'
                }`}
              >
                <span className="block font-semibold wrap-anywhere">{marketOverviewTitle(overview)}</span>
                <span className="mt-1 block text-caption text-fg-muted">{marketOverviewDescriptor(overview)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
