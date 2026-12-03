import { useQuery } from '@tanstack/react-query';
import { getJson } from '../../../api/queryFetch';
import { queryKeys } from '../../../api/queryKeys';
import { useAuth } from '../../../helpers/AuthContent';

export const userCreditQuery = (username, token) => ({
  queryKey: queryKeys.userCredit(username),
  queryFn: ({ signal }) =>
    getJson(`/v0/usercredit/${username}`, { signal, token, fallbackMessage: 'Failed to fetch user credit' }).then((data) => data.credit),
  enabled: Boolean(username) && Boolean(token),
});

const useUserCredit = (username) => {
  const { token } = useAuth();
  const query = useQuery(userCreditQuery(username, token));

  return {
    userCredit: query.data ?? null,
    loading: query.isLoading,
    error: query.error ? query.error.toString() : null,
  };
};

export default useUserCredit;
