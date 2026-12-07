import { queryOptions } from '@tanstack/react-query';
import { getJson } from '../../../api/queryFetch';
import { queryKeys } from '../../../api/queryKeys';
import type { GroupDetailsBody } from './groupAnswers';

// The group page and the grouped market layout read the same cached body, so the redirect between them refetches nothing.
export const groupDataQuery = (groupId: string | number | null | undefined) => queryOptions({
  queryKey: queryKeys.groupData(groupId),
  queryFn: ({ signal }) =>
    getJson<GroupDetailsBody>(`/v0/market-groups/${groupId}`, {
      signal,
      reasonMessages: { RATE_LIMITED: 'Grouped market details are loading. Wait a moment and try again.' },
      fallbackMessage: 'Failed to fetch market group details.',
    }),
  enabled: Boolean(groupId),
});
