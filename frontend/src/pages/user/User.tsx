import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { API_URL } from '../../config';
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
  const [userData, setUserData] = useState<UserInfo | null>(null);
  const [failed, setFailed] = useState(false);
  // Only mounted on /user/:username, so the param is always present (v7 types it string | undefined).
  const { username } = useParams() as { username: string };
  const { isLoggedIn, username: loggedInUsername, token } = useAuth();

  useEffect(() => {
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : {};
    setUserData(null);
    setFailed(false);
    fetch(`${API_URL}/v0/userinfo/${username}`, { headers })
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to fetch user data: ${response.status}`);
        return response.json();
      })
      .then((data) => setUserData(data))
      .catch((error) => {
        console.error('Error fetching user data:', error);
        setFailed(true);
      });
  }, [username, token]);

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
