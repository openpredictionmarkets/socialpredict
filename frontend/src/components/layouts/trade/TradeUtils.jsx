import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys, invalidateAfterTrade } from '../../../api/queryKeys';
import { useAuth } from '../../../helpers/AuthContent';
import {
  fetchTradingFees,
  fetchUserPosition,
  NO_SELLABLE_SHARES_MESSAGE,
  placeBet,
  quoteSale,
  sellShares,
} from '../../../api/tradeApi';

export { NO_SELLABLE_SHARES_MESSAGE };

export const submitBet = (betData, token, onSuccess, onError) => {
  placeBet({ token, ...betData })
    .then(onSuccess)
    .catch(onError);
};

export const fetchUserShares = async (marketId, token) => fetchUserPosition({ token, marketId });

// Fees are server setup, unchanged between deploys.
export const useTradingFees = (token) =>
  useQuery({
    queryKey: ['setup', 'fees'],
    queryFn: ({ signal }) => fetchTradingFees({ token, signal }),
    enabled: Boolean(token),
    staleTime: Infinity,
  });

// Under the market's key, so a trade on it refreshes what the sell form offers.
export const useUserShares = (marketId, token) => {
  const { username } = useAuth();
  return useQuery({
    queryKey: [...queryKeys.market(marketId), 'position', username],
    queryFn: () => fetchUserShares(marketId, token),
    enabled: Boolean(marketId && token),
    retry: false,
  });
};

// Refreshes everything a trade on `market` changes: its prices, chart and activity, the group, balances and lists.
export const useAfterTrade = (marketId, market) => {
  const client = useQueryClient();
  const { username } = useAuth();
  const groupId = market?.marketGroup?.id;
  return useCallback(() => invalidateAfterTrade(client, { marketId, groupId, username }), [client, marketId, groupId, username]);
};

export const fetchSaleQuote = async (saleData, token) => quoteSale({ token, ...saleData });

export const submitSale = (saleData, token, onSuccess, onError) => {
  sellShares({ token, ...saleData })
    .then(onSuccess)
    .catch(onError);
};
