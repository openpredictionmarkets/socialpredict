import { queryOptions } from '@tanstack/react-query';
import { listAdminLifecycleMarkets } from './lifecycleMarketsApi';
import { listAdminMarketDescriptionAmendments } from './marketDescriptionAmendmentsApi';
import { listAdminMarketGroupAnswerAdditions } from './moderationApi';
import { queryKeys } from './queryKeys';

export interface PendingAdminReviewCounts {
  pendingMarkets: number;
  pendingAmendments: number;
  pendingAnswers: number;
}

export const emptyPendingAdminReviewCounts: PendingAdminReviewCounts = {
  pendingMarkets: 0,
  pendingAmendments: 0,
  pendingAnswers: 0,
};

export const totalPendingReviewCount = (counts: PendingAdminReviewCounts | null | undefined) => (
  Number(counts?.pendingMarkets || 0) +
  Number(counts?.pendingAmendments || 0) +
  Number(counts?.pendingAnswers || 0)
);

const fetchPendingAdminReviewCounts = (token: string | null | undefined) => Promise.all([
  listAdminLifecycleMarkets({ token, status: 'proposed', limit: 1, offset: 0 }),
  listAdminMarketDescriptionAmendments({ token, status: 'pending', limit: 1, offset: 0 }),
  listAdminMarketGroupAnswerAdditions({ token, status: 'pending', limit: 1, offset: 0 }),
]).then(([marketsResult, amendmentsResult, answersResult]) => ({
  pendingMarkets: Number(marketsResult.total ?? marketsResult.markets?.length ?? 0),
  pendingAmendments: Number(amendmentsResult.total ?? amendmentsResult.amendments?.length ?? 0),
  pendingAnswers: Number(answersResult.total ?? answersResult.additions?.length ?? 0),
}));

// Shared by the nav badge and the review page tabs. Polls once a minute; a failure shows zero until the next poll.
export const reviewCountsQuery = (token: string | null | undefined, enabled: boolean) => queryOptions({
  queryKey: queryKeys.reviewCounts(),
  queryFn: () => fetchPendingAdminReviewCounts(token),
  enabled: Boolean(token) && enabled,
  staleTime: 10_000,
  refetchInterval: 60_000,
  retry: false,
});
