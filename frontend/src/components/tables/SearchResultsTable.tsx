import React from 'react';
import MarketList, { EmptyState } from '../markets/MarketList';
import type { SearchOutcome } from '../search/GlobalSearchBar';

const statusTitle = (status: string) => (status === 'all' ? 'All markets' : `${status.charAt(0).toUpperCase()}${status.slice(1)} markets`);

const SearchResultsTable = ({ searchResults }: { searchResults: SearchOutcome }) => {
  if (!searchResults) return null;

  if (searchResults.error) {
    return <EmptyState title='Search failed'>{searchResults.error}</EmptyState>;
  }

  if (searchResults.totalCount === 0) {
    return (
      <EmptyState title={`No markets match “${searchResults.query}”`}>
        Try a shorter phrase or a different status filter.
      </EmptyState>
    );
  }

  return (
    <div className='space-y-8'>
      <p className='text-body-sm text-fg-muted' aria-live='polite'>
        <span className='tabular font-semibold text-fg'>{searchResults.totalCount}</span>{' '}
        {searchResults.totalCount === 1 ? 'market matches' : 'markets match'} “{searchResults.query}”
      </p>
      {searchResults.primaryCount > 0 && (
        <section aria-labelledby='search-primary'>
          <h2 id='search-primary' className='mb-3 text-body-sm font-semibold text-fg-secondary'>
            {statusTitle(searchResults.primaryStatus)} <span className='tabular text-fg-muted'>({searchResults.primaryCount})</span>
          </h2>
          <MarketList markets={searchResults.primaryResults} label='Search results' />
        </section>
      )}
      {searchResults.fallbackUsed && searchResults.fallbackCount > 0 && (
        <section aria-labelledby='search-fallback'>
          <h2 id='search-fallback' className='mb-3 text-body-sm font-semibold text-fg-secondary'>
            In other statuses <span className='tabular text-fg-muted'>({searchResults.fallbackCount})</span>
          </h2>
          <MarketList markets={searchResults.fallbackResults} label='More search results' />
        </section>
      )}
    </div>
  );
};

export default SearchResultsTable;
