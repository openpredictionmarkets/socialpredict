import { useQuery } from '@tanstack/react-query';
import type { UseQueryOptions } from '@tanstack/react-query';
import { getJson } from '../api/queryFetch';
import { queryKeys } from '../api/queryKeys';
import { privateProfileQuery } from '../api/userQueries';
import { useAuth } from '../helpers/AuthContent';
import type { PrivateProfile, UserInfo } from '../api/types';

const useUserData = (username: string | null | undefined, usePrivateProfile = false) => {
  const { token } = useAuth();
  const query = useQuery<PrivateProfile | UserInfo>({
    ...(usePrivateProfile
      // The shared options are typed for PrivateProfile alone; this query's data is either profile shape.
      ? privateProfileQuery(username, token) as UseQueryOptions<PrivateProfile | UserInfo>
      : {
          queryKey: queryKeys.userInfo(username),
          queryFn: ({ signal }) => getJson<UserInfo>(`/v0/userinfo/${username}`, { signal, token, fallbackMessage: 'Failed to fetch user data' }),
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
