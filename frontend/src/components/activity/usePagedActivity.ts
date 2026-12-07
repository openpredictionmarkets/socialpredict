import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';
import { getJson } from '../../api/queryFetch';
import type { Freshness } from '../../api/types';

export const ACTIVITY_PAGE_SIZE = 20;
const EMPTY = { rows: [], hasNext: false, freshness: null };

export interface ParsedActivity<Row> {
  rows?: Row[];
  total?: number;
  freshness?: Freshness | null;
}

interface PagedActivityOptions<Payload, Row> {
  baseKey: QueryKey;
  path: string;
  token?: string | null;
  parse: (payload: Payload) => ParsedActivity<Row> | null | undefined;
  shape?: (rows: Row[]) => Row[];
  enabled?: boolean;
}

interface ActivityPage<Row> {
  rows: Row[];
  hasNext: boolean;
  freshness: Freshness | null;
}

/**
 * One page of an activity table. Asks for one row more than a page to learn whether another page exists,
 * and keeps the current rows on screen while the next page loads.
 * `parse(payload)` returns { rows, total?, freshness? }; `shape(pageRows)` may sort or filter the visible page.
 */
export const usePagedActivity = <Payload, Row>({ baseKey, path, token, parse, shape = (rows) => rows, enabled = true }: PagedActivityOptions<Payload, Row>) => {
  const [page, setPage] = useState(0);
  const offset = page * ACTIVITY_PAGE_SIZE;
  const query = useQuery<ActivityPage<Row>>({
    queryKey: [...baseKey, page],
    queryFn: ({ signal }) =>
      getJson<Payload>(`${path}${path.includes('?') ? '&' : '?'}limit=${ACTIVITY_PAGE_SIZE + 1}&offset=${offset}`, { signal, token }).then((payload) => {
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
