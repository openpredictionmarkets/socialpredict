import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys, invalidateAfterTrade } from '../../../api/queryKeys';
import { useAuth } from '../../../helpers/AuthContent';
import { setupQuery } from '../../../api/setupQueries';
import {
  fetchUserPosition,
  NO_SELLABLE_SHARES_MESSAGE,
  placeBet,
  quoteSale,
  sellShares,
} from '../../../api/tradeApi';
import type { OrderInput } from '../../../api/tradeApi';
import type { ApiError, PlaceBetResponse, SellResponse, Setup } from '../../../api/types';

type Id = string | number;
type Token = string | null | undefined;
type Order = Omit<OrderInput, 'token'>;

export { NO_SELLABLE_SHARES_MESSAGE };

export const submitBet = (betData: Order, token: Token, onSuccess: (result: PlaceBetResponse) => void, onError: (error: ApiError) => void) => {
  placeBet({ token, ...betData })
    .then(onSuccess)
    .catch(onError);
};

export const fetchUserShares = async (marketId: Id, token: Token) => fetchUserPosition({ token, marketId });

// Fees are server setup, unchanged between deploys.
const selectBetFees = (setup: Setup) => setup?.betting?.betFees || null;

export const useTradingFees = (token: Token) =>
  useQuery({
    ...setupQuery(),
    select: selectBetFees,
    enabled: Boolean(token),
  });

// Under the market's key, so a trade on it refreshes what the sell form offers.
export const useUserShares = (marketId: Id, token: Token) => {
  const { username } = useAuth();
  return useQuery({
    queryKey: [...queryKeys.market(marketId), 'position', username],
    queryFn: () => fetchUserShares(marketId, token),
    enabled: Boolean(marketId && token),
    retry: false,
  });
};

// Refreshes everything a trade on `market` changes: its prices, chart and activity, the group, balances and lists.
export const useAfterTrade = (marketId: Id, market: { marketGroup?: { id?: Id | null } | null } | null | undefined) => {
  const client = useQueryClient();
  const { username } = useAuth();
  const groupId = market?.marketGroup?.id;
  return useCallback(() => invalidateAfterTrade(client, { marketId, groupId, username }), [client, marketId, groupId, username]);
};

export const fetchSaleQuote = async (saleData: Order, token: Token) => quoteSale({ token, ...saleData });

export const submitSale = (saleData: Order, token: Token, onSuccess: (result: SellResponse) => void, onError: (error: ApiError) => void) => {
  sellShares({ token, ...saleData })
    .then(onSuccess)
    .catch(onError);
};
