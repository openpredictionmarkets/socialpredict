import { useQuery } from '@tanstack/react-query';
import { getJson } from '../api/queryFetch';
import { queryKeys } from '../api/queryKeys';
import { privateProfileQuery } from '../api/userQueries';
import { useAuth } from '../helpers/AuthContent';

const useUserData = (username, usePrivateProfile = false) => {
  const { token } = useAuth();
  const query = useQuery({
    ...(usePrivateProfile
      ? privateProfileQuery(username, token)
      : {
          queryKey: queryKeys.userInfo(username),
          queryFn: ({ signal }) => getJson(`/v0/userinfo/${username}`, { signal, token, fallbackMessage: 'Failed to fetch user data' }),
        }),
    enabled: Boolean(token) && Boolean(username || usePrivateProfile),
  });

  return {
    userData: query.data ?? null,
    userLoading: query.isLoading,
    userError: query.error ? query.error.toString() : null,
  };
};

export default useUserData;
