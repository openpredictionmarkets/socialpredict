import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';
import { useDebouncedValue } from '../../../../hooks/useDebouncedValue';

export interface ReviewListParams {
  filter: string;
  search: string;
  page: number;
}

interface ReviewListOptions<Data> {
  filter: string;
  queryKey: (params: ReviewListParams) => QueryKey;
  fetchPage: (params: ReviewListParams) => Promise<Data>;
  enabled?: boolean;
}

/**
 * One page of a searchable governance list. The filter (a status or user type), search and page settle
 * for 300 ms together before a request, and a new filter or search starts again at the first page.
 * The previous rows stay on screen while the next page loads; a failed load shows none.
 * Every visit loads fresh, as these lists change under other admins and moderators.
 */
export const useReviewList = <Data>({ filter, queryKey, fetchPage, enabled = true }: ReviewListOptions<Data>) => {
  const queryClient = useQueryClient();
  const [search, setSearchValue] = useState('');
  const [page, setPage] = useState(0);
  const [pageFilter, setPageFilter] = useState(filter);
  if (pageFilter !== filter) {
    setPageFilter(filter);
    setPage(0);
  }

  const params = useDebouncedValue(useMemo(() => ({ filter, search, page }), [filter, search, page]), 300);
  const key = queryKey(params);
  const query = useQuery({
    queryKey: key,
    queryFn: () => fetchPage(params),
    enabled,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });

  const setSearch = (value: string) => {
    setSearchValue(value);
    setPage(0);
  };

  // For edits the response already describes: update the rows on screen without a refetch.
  const patch = (update: (data: Data) => Data) => queryClient.setQueryData<Data>(key, (current) => (current === undefined ? current : update(current)));

  return { query, search, setSearch, page, setPage, patch };
};
