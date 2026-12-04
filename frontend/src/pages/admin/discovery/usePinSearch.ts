import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getMarketDetails, searchMarkets } from '../../../api/marketsApi';
import { queryKeys } from '../../../api/queryKeys';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { marketDetailsSelectedDescriptor, marketDetailsSelectedTitle, uniqueMarketPinResults } from './pinOverview';
import type { SearchMarketsResponse } from '../../../api/types';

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

// Active markets matching at least two typed characters, 250 ms after the last keystroke. The last results stay up while the next load.
export const usePinSearch = (query: string, tagSlug: string) => {
  const trimmed = query.trim();
  const debounced = useDebouncedValue(trimmed, 250);
  const active = trimmed.length >= 2 && debounced.length >= 2;
  const search = useQuery({
    queryKey: queryKeys.admin('pin-search', tagSlug, debounced),
    queryFn: ({ signal }) => searchMarkets(debounced, 'active', 24, tagSlug ? { tagSlug, signal } : { signal }),
    select: toResults,
    enabled: active,
    placeholderData: keepPreviousData,
  });
  return {
    results: active && !search.isError ? search.data || [] : [],
    searching: active && search.isFetching,
    searchError: active && search.isError ? search.error.message || 'Unable to search active markets.' : '',
  };
};
