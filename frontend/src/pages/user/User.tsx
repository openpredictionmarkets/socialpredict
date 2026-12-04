import React from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../helpers/AuthContent';
import SiteTabs from '../../components/tabs/SiteTabs';
import Icon from '../../components/ui/Icon';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { EmptyState } from '../../components/markets/MarketList';
import { ProfileHeader } from '../../components/layouts/profile/ProfileKit';
import UserInfoTabContent from '../../components/layouts/profile/public/UserInfoTabContent';
import PortfolioTabContent from '../../components/layouts/profile/public/PortfolioTabContent';
import UserFinancialStatementsLayout from '../../components/layouts/profile/public/UserFinancialStatementsLayout';
import OwnedMarketsTabContent from '../../components/layouts/profile/public/OwnedMarketsTabContent';
import type { UserInfo } from '../../api/types';

const User = () => {
  // Only mounted on /user/:username, so the param is always present (v7 types it string | undefined).
  const { username } = useParams() as { username: string };
  const { isLoggedIn, username: loggedInUsername, token } = useAuth();
  const userQuery = useQuery({
    queryKey: queryKeys.userInfo(username),
    queryFn: ({ signal }) => getJson<UserInfo>(`/v0/userinfo/${username}`, { signal, token, fallbackMessage: 'Failed to fetch user data' }),
  });
  const userData = userQuery.data ?? null;
  const failed = userQuery.isError;

  if (failed) {
    return (
      <EmptyState
        title='User not found'
        action={
          <Link to='/markets' className='btn btn-secondary'>
            Browse markets
          </Link>
        }
      >
        There is no player called @{username}, or the profile could not be loaded.
      </EmptyState>
    );
  }

  if (!userData) return <LoadingSpinner label='Loading profile' />;

  const isOwnProfile = isLoggedIn && loggedInUsername === username;
  const userProfileTabs = [
    { label: 'Overview', content: <UserInfoTabContent username={username} userData={userData} /> },
    { label: 'Portfolio', content: <PortfolioTabContent username={username} /> },
    { label: 'Markets', content: <OwnedMarketsTabContent username={username} /> },
    { label: 'Financials', content: <UserFinancialStatementsLayout username={username} /> },
  ];

  return (
    <div className='min-w-0 space-y-6'>
      <ProfileHeader
        userData={userData}
        actions={
          isOwnProfile && (
            <Link to='/profile' className='btn btn-secondary btn-sm'>
              <Icon name='edit' size={16} />
              Edit profile
            </Link>
          )
        }
      />
      <SiteTabs tabs={userProfileTabs} defaultTab='Overview' label='Profile sections' />
    </div>
  );
};

export default User;
