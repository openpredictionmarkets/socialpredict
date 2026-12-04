import { useQuery } from '@tanstack/react-query';
import { getJson } from '../api/queryFetch';
import { queryKeys } from '../api/queryKeys';
import { privateProfileQuery } from '../api/userQueries';
import { useAuth } from '../helpers/AuthContent';
import type { PrivateProfile, UserInfo } from '../api/types';

const useUserData = (username: string | null | undefined, usePrivateProfile = false) => {
  const { token } = useAuth();
  // Only the key and fetcher are taken from the shared options: their full type is tied to PrivateProfile alone.
  const privateProfile = privateProfileQuery(username, token);
  const query = useQuery<PrivateProfile | UserInfo>({
    ...(usePrivateProfile
      ? { queryKey: privateProfile.queryKey, queryFn: privateProfile.queryFn }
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
