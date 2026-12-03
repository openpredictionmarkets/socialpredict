import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getJson } from '../../api/queryFetch';

export const ACTIVITY_PAGE_SIZE = 20;
const EMPTY = { rows: [], hasNext: false, freshness: null };

/**
 * One page of an activity table. Asks for one row more than a page to learn whether another page exists,
 * and keeps the current rows on screen while the next page loads.
 * `parse(payload)` returns { rows, total?, freshness? }; `shape(pageRows)` may sort or filter the visible page.
 */
export const usePagedActivity = ({ baseKey, path, token, parse, shape = (rows) => rows, enabled = true }) => {
  const [page, setPage] = useState(0);
  const offset = page * ACTIVITY_PAGE_SIZE;
  const query = useQuery({
    queryKey: [...baseKey, page],
    queryFn: ({ signal }) =>
      getJson(`${path}${path.includes('?') ? '&' : '?'}limit=${ACTIVITY_PAGE_SIZE + 1}&offset=${offset}`, { signal, token }).then((payload) => {
        const { rows = [], total, freshness = null } = parse(payload) || {};
        return {
          rows: shape(rows.slice(0, ACTIVITY_PAGE_SIZE)),
          hasNext: Number(total) > offset + ACTIVITY_PAGE_SIZE || rows.length > ACTIVITY_PAGE_SIZE,
          freshness,
        };
      }),
    enabled,
    placeholderData: keepPreviousData,
  });
  return { ...(query.data ?? EMPTY), loading: query.isLoading, error: query.error, page, setPage };
};
