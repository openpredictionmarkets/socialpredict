import { queryOptions } from '@tanstack/react-query';
import { getJson } from './queryFetch';
import { queryKeys } from './queryKeys';
import type { FinancialResponse, Portfolio, PrivateProfile, UserCreditResponse } from './types';

// Read by the profile page and refreshed by the auth provider on login, through the same cache entry.
// No abort signal: the auth refresh needs the answer even when the profile page unmounts mid-request.
export const privateProfileQuery = (username: string | null | undefined, token: string | null | undefined) => queryOptions({
  queryKey: queryKeys.privateProfile(username),
  queryFn: () => getJson<PrivateProfile>('/v0/privateprofile', { token, fallbackMessage: 'Failed to fetch user data' }),
});

// Shared by the balance chip, profile banner and profile tabs, so each figure is fetched once.
export const userCreditQuery = (username: string | null | undefined, token: string | null | undefined) => queryOptions({
  queryKey: queryKeys.userCredit(username),
  queryFn: ({ signal }) =>
    getJson<UserCreditResponse>(`/v0/usercredit/${username}`, { signal, token, fallbackMessage: 'Failed to fetch user credit' }).then((data) => data.credit),
  enabled: Boolean(username) && Boolean(token),
});

export const portfolioQuery = (username: string | null | undefined, token: string | null | undefined) => queryOptions({
  queryKey: queryKeys.portfolio(username),
  queryFn: ({ signal }) =>
    getJson<Portfolio>(`/v0/portfolio/${username}`, { signal, token, fallbackMessage: 'Failed to fetch portfolio' })
      .then((data) => ({ ...data, portfolioItems: data?.portfolioItems || [] })),
  enabled: Boolean(username) && Boolean(token),
});

export const financialQuery = (username: string | null | undefined, token: string | null | undefined) => queryOptions({
  queryKey: queryKeys.financial(username),
  queryFn: ({ signal }) =>
    getJson<FinancialResponse>(`/v0/users/${username}/financial`, { signal, token, fallbackMessage: 'Failed to fetch financial data' }).then((data) => data?.financial ?? null),
  enabled: Boolean(username) && Boolean(token),
});
