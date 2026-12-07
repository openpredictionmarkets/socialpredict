import React, { useEffect, useRef, useState } from 'react';
import { searchMarkets } from '../../api/marketsApi';
import Icon from '../ui/Icon';
import LoadingSpinner from '../loaders/LoadingSpinner';
import type { SearchMarketsResponse } from '../../api/types';

// The failure carries the one message sent below; as a literal it is always truthy, so `if (results.error)` narrows.
export type SearchOutcome = (SearchMarketsResponse & { error?: undefined }) | { error: 'Search failed. Please try again.' } | null;

interface GlobalSearchBarProps {
  onSearchResults: (results: SearchOutcome) => void;
  currentStatus: string;
  setIsSearching: (searching: boolean) => void;
  tagSlug?: string;
  className?: string;
}

const GlobalSearchBar = ({ onSearchResults, currentStatus, setIsSearching, tagSlug = '', className = '' }: GlobalSearchBarProps) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      const q = query.trim();
      if (!q) {
        onSearchResults(null);
        setIsSearching(false);
        return;
      }
      setLoading(true);
      setIsSearching(true);
      try {
        onSearchResults(await searchMarkets(q, currentStatus, 20, { tagSlug }));
      } catch {
        onSearchResults({ error: 'Search failed. Please try again.' });
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timeoutId);
    // Search reruns when the query, status filter or topic changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, currentStatus, tagSlug]);

  const clear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <div role='search' className={`relative ${className}`}>
      <label htmlFor='market-search' className='sr-only'>
        Search markets
      </label>
      <Icon name='search' size={18} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted' />
      <input
        ref={inputRef}
        id='market-search'
        type='search'
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && query && clear()}
        placeholder='Search markets'
        autoComplete='off'
        className='input pl-10 pr-20 [&::-webkit-search-cancel-button]:hidden'
      />
      <div className='absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1'>
        {loading && <LoadingSpinner size={14} label='Searching' block={false} />}
        {query && (
          <button
            type='button'
            onClick={clear}
            className='inline-flex h-8 w-8 items-center justify-center rounded-sm text-fg-muted hover:bg-surface-3 hover:text-fg'
            aria-label='Clear search'
          >
            <Icon name='close' size={16} />
          </button>
        )}
      </div>
    </div>
  );
};

export default GlobalSearchBar;
