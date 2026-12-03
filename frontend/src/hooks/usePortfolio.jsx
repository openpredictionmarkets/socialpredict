import { useQuery } from '@tanstack/react-query';
import { portfolioQuery } from '../api/userQueries';
import { useAuth } from '../helpers/AuthContent';

const EMPTY_PORTFOLIO = { portfolioItems: [] };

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
