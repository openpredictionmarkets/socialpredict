import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../helpers/AuthContent';
import { queryKeys } from '../../api/queryKeys';
import { listMyMarketDescriptionAmendments } from '../../api/marketDescriptionAmendmentsApi';
import { listMarketGroupAnswerAdditionsForReview } from '../../api/marketsApi';
import { isGroupedAmendment } from './marketChanges';
import type { MarketDescriptionAmendment, MarketGroupAnswerAddition } from '../../api/types';

interface MarketChanges {
  amendments: MarketDescriptionAmendment[];
  answerOptions: MarketGroupAnswerAddition[];
}

const EMPTY: MarketChanges = { amendments: [], answerOptions: [] };

const fetchMarketChanges = async (token: string | null | undefined, marketType: string, status: string): Promise<MarketChanges> => {
  const amendmentData = await listMyMarketDescriptionAmendments({ token, status, limit: 200 });
  const amendments = (amendmentData.amendments || []).filter((amendment) => (
    marketType === 'grouped' ? isGroupedAmendment(amendment) : !isGroupedAmendment(amendment)
  ));
  if (marketType !== 'grouped') return { amendments, answerOptions: [] };
  const answerOptionData = await listMarketGroupAnswerAdditionsForReview({ token, status, limit: 200 });
  return { amendments, answerOptions: answerOptionData.additions || [] };
};

// The moderator's own amendments and, for grouped markets, the answer options waiting on them. Loaded fresh on each visit.
export const useProfileMarketChanges = (marketType: string, status: string) => {
  const { token, username } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = queryKeys.profileChanges(username, { marketType, status });
  const query = useQuery({
    queryKey,
    queryFn: () => fetchMarketChanges(token, marketType, status),
    staleTime: 0,
  });

  const removeAnswerOption = (additionId: number) => queryClient.setQueryData<MarketChanges>(queryKey, (data) => data && {
    ...data,
    answerOptions: data.answerOptions.filter((item) => item.id !== additionId),
  });

  return {
    ...(query.isError || !query.data ? EMPTY : query.data),
    loading: query.isFetching,
    loadError: query.isError ? query.error.message || 'Unable to load market changes.' : '',
    removeAnswerOption,
  };
};
