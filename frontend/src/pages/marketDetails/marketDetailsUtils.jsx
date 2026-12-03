import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';

// Raw (un-normalised) market payload. No caller uses it today; MarketDetails uses useMarketDetails.
export const useFetchMarketData = () => {
    const { marketId } = useParams();
    const { data, refetch } = useQuery({
        queryKey: queryKeys.marketRaw(marketId),
        queryFn: ({ signal }) => getJson(`/v0/markets/${marketId}`, { signal }),
        enabled: Boolean(marketId),
    });
    const refetchData = useCallback(() => {
        refetch();
    }, [refetch]);

    return { details: data ?? null, refetchData };
};

export const calculateCurrentProbability = (details) => {
    if (!details || !details.probabilityChanges) return 0;

    const currentProbability = details.probabilityChanges.length > 0
        ? details.probabilityChanges[details.probabilityChanges.length - 1].probability
        : details.market.initialProbability;

    return parseFloat(currentProbability.toFixed(2));
};
