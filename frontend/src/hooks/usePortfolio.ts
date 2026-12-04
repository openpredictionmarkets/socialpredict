import { useQuery } from '@tanstack/react-query';
import { portfolioQuery } from '../api/userQueries';
import { useAuth } from '../helpers/AuthContent';

import type { Portfolio } from '../api/types';

const EMPTY_PORTFOLIO: Partial<Portfolio> & Pick<Portfolio, 'portfolioItems'> = { portfolioItems: [] };

const usePortfolio = (username: string | null | undefined) => {
  const { token } = useAuth();
  const query = useQuery(portfolioQuery(username, token));

  return {
    portfolio: query.data ?? EMPTY_PORTFOLIO,
    portfolioLoading: query.isLoading,
    portfolioError: query.error ? query.error.toString() : null,
  };
};

export default usePortfolio;
