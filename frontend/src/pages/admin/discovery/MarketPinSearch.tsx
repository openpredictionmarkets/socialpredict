import { useEffect, useState } from 'react';
import { getMarketDetails, searchMarkets } from '../../../api/marketsApi';
import { Field, textInputClass } from './EditorKit';
import {
  marketDetailsSelectedDescriptor,
  marketDetailsSelectedTitle,
  marketOverviewDescriptor,
  marketOverviewId,
  marketOverviewTitle,
  uniqueMarketPinResults,
} from './pinOverview';
import type { EditorPin } from './layoutModel';
import type { PinOverview } from './pinOverview';

export const MarketPinSearch = ({ pin, onSelect, tagSlug = '' }: { pin: EditorPin; onSelect: (marketId: number) => void; tagSlug?: string }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PinOverview[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [selectedTitle, setSelectedTitle] = useState('');
  const [selectedDescriptor, setSelectedDescriptor] = useState('');
  const [loadingSelectedTitle, setLoadingSelectedTitle] = useState(false);

  useEffect(() => {
    const marketId = Number(pin.marketId);
    if (!marketId) {
      setSelectedTitle('');
      setSelectedDescriptor('');
      setLoadingSelectedTitle(false);
      return undefined;
    }

    let ignore = false;
    setLoadingSelectedTitle(true);
    getMarketDetails(marketId)
      .then((details) => {
        if (!ignore) {
          setSelectedTitle(marketDetailsSelectedTitle(details, marketId));
          setSelectedDescriptor(marketDetailsSelectedDescriptor(details, marketId));
        }
      })
      .catch(() => {
        if (!ignore) {
          setSelectedTitle(`Market #${marketId}`);
          setSelectedDescriptor(`Market #${marketId}`);
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoadingSelectedTitle(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [pin.marketId]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError('');
      return undefined;
    }

    let ignore = false;
    const timeoutId = setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const response = await searchMarkets(trimmed, 'active', 24, tagSlug ? { tagSlug } : {});
        if (!ignore) {
          setResults(uniqueMarketPinResults(response.primaryResults || []).slice(0, 8));
        }
      } catch (err) {
        if (!ignore) {
          setSearchError((err as Error).message || 'Unable to search active markets.');
          setResults([]);
        }
      } finally {
        if (!ignore) {
          setSearching(false);
        }
      }
    }, 250);

    return () => {
      ignore = true;
      clearTimeout(timeoutId);
    };
  }, [query, tagSlug]);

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
                  setSelectedTitle(marketOverviewTitle(overview));
                  setSelectedDescriptor(marketOverviewDescriptor(overview));
                  onSelect(id);
                  setQuery('');
                  setResults([]);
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
