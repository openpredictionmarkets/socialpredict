import { useQuery } from '@tanstack/react-query';
import { userCreditQuery } from '../../../api/userQueries';
import { useAuth } from '../../../helpers/AuthContent';

const useUserCredit = (username: string | null | undefined) => {
  const { token } = useAuth();
  const query = useQuery(userCreditQuery(username, token));

  return {
    userCredit: query.data ?? null,
    loading: query.isLoading,
    error: query.error ? query.error.toString() : null,
  };
};

export default useUserCredit;
