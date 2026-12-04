import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMarketDetails, searchMarkets } from '../../../api/marketsApi';
import { queryKeys } from '../../../api/queryKeys';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { marketDetailsSelectedDescriptor, marketDetailsSelectedTitle, uniqueMarketPinResults } from './pinOverview';
import type { SearchMarketsResponse } from '../../../api/types';
import type { PinOverview } from './pinOverview';

// The title and descriptor of the market a pin points at.
export const useSelectedPinMarket = (marketId: number) => {
  const query = useQuery({
    queryKey: [...queryKeys.market(marketId), 'raw'],
    queryFn: () => getMarketDetails(marketId),
    enabled: marketId > 0,
  });
  const fallback = query.isError ? `Market #${marketId}` : '';
  return {
    selectedTitle: query.data ? marketDetailsSelectedTitle(query.data, marketId) : fallback,
    selectedDescriptor: query.data ? marketDetailsSelectedDescriptor(query.data, marketId) : fallback,
    loadingSelectedTitle: query.isFetching,
  };
};

const toResults = (response: SearchMarketsResponse) => uniqueMarketPinResults(response.primaryResults || []).slice(0, 8);
const NO_RESULTS: PinOverview[] = [];

// Active markets matching at least two typed characters, searched 250 ms after the last keystroke. Results stay up
// while the next search waits and loads, and clear when the field drops below two characters.
export const usePinSearch = (query: string, tagSlug: string) => {
  const trimmed = query.trim();
  const debounced = useDebouncedValue(trimmed, 250);
  const active = trimmed.length >= 2;
  const settled = active && debounced === trimmed;
  const search = useQuery({
    queryKey: queryKeys.admin('pin-search', tagSlug, debounced),
    queryFn: ({ signal }) => searchMarkets(debounced, 'active', 24, tagSlug ? { tagSlug, signal } : { signal }),
    select: toResults,
    enabled: settled,
  });
  const [results, setResults] = useState<PinOverview[]>(NO_RESULTS);
  const next = !active ? NO_RESULTS : !settled ? results : search.isError ? NO_RESULTS : search.data ?? results;
  if (next !== results) setResults(next);
  const [error, setError] = useState('');
  const failure = search.isError ? search.error.message || 'Unable to search active markets.' : '';
  const nextError = !active ? '' : !settled ? error : search.isFetching ? '' : failure;
  if (nextError !== error) setError(nextError);
  return { results: next, searching: settled && search.isFetching, searchError: nextError };
};
