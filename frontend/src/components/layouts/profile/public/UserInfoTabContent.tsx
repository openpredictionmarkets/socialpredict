import React from 'react';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import { PERSONAL_LINK_KEYS, PersonalLinks } from '../ProfileKit';
import type { UserInfo } from '../../../../api/types';

// Credits now live in the profile banner, so this tab is the public bio card.
// The user page also passes username, which this tab does not read.
const UserInfoTabContent = ({ userData }: { username?: string; userData: UserInfo | null | undefined }) => {
  if (!userData) return <LoadingSpinner label='Loading profile' />;
  return (
    <dl className='divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-1'>
      <div className='grid gap-1 px-5 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]'>
        <dt className='text-body-sm text-fg-muted'>Bio</dt>
        <dd className='whitespace-pre-line text-body text-fg wrap-anywhere'>{userData.description || <span className='text-fg-muted'>No bio yet</span>}</dd>
      </div>
      <div className='grid gap-1 px-5 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]'>
        <dt className='text-body-sm text-fg-muted'>Links</dt>
        <dd className='min-w-0 text-body-sm'>
          <PersonalLinks links={PERSONAL_LINK_KEYS.map((key) => userData[key])} />
        </dd>
      </div>
      <div className='grid gap-1 px-5 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]'>
        <dt className='text-body-sm text-fg-muted'>Username</dt>
        <dd className='font-mono text-body-sm text-fg'>{userData.username}</dd>
      </div>
    </dl>
  );
};

export default UserInfoTabContent;
