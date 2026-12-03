import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../../../api/httpClient';
import { useAuth } from '../../../../helpers/AuthContent';
import { CoinAmount } from '../../../ui/Market';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import { PERSONAL_LINK_KEYS, PersonalLinks } from '../ProfileKit';

const UserInfoTabContent = ({ username, userData }) => {
  const [userCredit, setUserCredit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isLoggedIn, token } = useAuth();

  useEffect(() => {
    const fetchUserCredit = async () => {
      try {
        const data = await apiRequest(`/v0/usercredit/${username}`, {
          authenticated: true,
          authToken: token,
          fallbackMessage: 'Error fetching user credit',
        });
        setUserCredit(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (username && token) {
      fetchUserCredit();
    } else {
      setUserCredit(null);
      setError(null);
      setLoading(false);
    }
  }, [username, token]);

  if (!userData) return <LoadingSpinner label='Loading profile' />;

  let credit;
  if (loading) credit = <LoadingSpinner block={false} label='Loading credits' />;
  else if (!isLoggedIn) credit = <span className='text-body-sm font-normal text-fg-muted'>Log in to see credits</span>;
  else if (error) credit = <span role='alert' className='text-body-sm font-normal text-no'>{error}</span>;
  else credit = userCredit?.credit != null ? <CoinAmount value={userCredit.credit} /> : 'N/A';

  return (
    <div className='grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]'>
      <dl className='divide-y divide-border-subtle rounded-md border border-border-subtle'>
        <div className='grid gap-1 px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)]'>
          <dt className='text-body-sm text-fg-muted'>Bio</dt>
          <dd className='whitespace-pre-line text-body text-fg wrap-anywhere'>{userData.description || <span className='text-fg-muted'>No bio yet</span>}</dd>
        </div>
        <div className='grid gap-1 px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)]'>
          <dt className='text-body-sm text-fg-muted'>Links</dt>
          <dd className='min-w-0 text-body-sm'>
            <PersonalLinks links={PERSONAL_LINK_KEYS.map((key) => userData[key])} />
          </dd>
        </div>
        <div className='grid gap-1 px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)]'>
          <dt className='text-body-sm text-fg-muted'>Username</dt>
          <dd className='font-mono text-body-sm text-fg'>{userData.username}</dd>
        </div>
      </dl>
      <div className='panel panel-pad h-max'>
        <p className='text-caption text-fg-muted'>Credits available</p>
        <p className='mt-1 text-h2 font-bold text-fg tabular'>{credit}</p>
        <p className='mt-1 text-caption text-fg-muted'>Spendable on trades and new markets</p>
      </div>
    </div>
  );
};

export default UserInfoTabContent;
