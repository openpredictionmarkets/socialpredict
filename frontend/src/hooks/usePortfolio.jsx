import { useQuery } from '@tanstack/react-query';
import { getJson } from '../api/queryFetch';
import { queryKeys } from '../api/queryKeys';
import { useAuth } from '../helpers/AuthContent';

const EMPTY_PORTFOLIO = { portfolioItems: [] };

export const portfolioQuery = (username, token) => ({
  queryKey: queryKeys.portfolio(username),
  queryFn: ({ signal }) =>
    getJson(`/v0/portfolio/${username}`, { signal, token, fallbackMessage: 'Failed to fetch portfolio' })
      .then((data) => ({ ...data, portfolioItems: data?.portfolioItems || [] })),
  enabled: Boolean(username) && Boolean(token),
});

const usePortfolio = (username) => {
  const { token } = useAuth();
  const query = useQuery(portfolioQuery(username, token));

  return {
    portfolio: query.data ?? EMPTY_PORTFOLIO,
    portfolioLoading: query.isLoading,
    portfolioError: query.error ? query.error.toString() : null,
  };
};

export default usePortfolio;
