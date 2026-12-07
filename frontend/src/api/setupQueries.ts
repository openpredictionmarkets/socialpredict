import { queryOptions } from '@tanstack/react-query';
import { getJson } from './queryFetch';
import { listMarketTags } from './marketTagsApi';
import { queryKeys } from './queryKeys';
import type { Setup } from './types';

// Server economics (create cost, answer policy, bet fees) change only on deploy, so one fetch per session.
export const setupQuery = () => queryOptions({
  queryKey: queryKeys.setup(),
  queryFn: ({ signal }) => getJson<Setup>('/v0/setup', { signal, fallbackMessage: 'Failed to load setup.' }),
  staleTime: Infinity,
});

// The public tag vocabulary; the admin tag editor invalidates it.
export const marketTagsQuery = () => queryOptions({
  queryKey: queryKeys.marketTags(),
  queryFn: () => listMarketTags(),
  staleTime: 5 * 60_000,
});
