import { useMemo } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../helpers/AuthContent';
import SiteTabs from '../../components/tabs/SiteTabs';
import useUserData from '../../hooks/useUserData';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { InlineAlert } from '../../components/trade/TradeFields';
import { ProfileHeader } from '../../components/layouts/profile/ProfileKit';
import { ErrorMessage } from './ProfileControls';
import {
  LEGACY_ACCOUNT_TAB,
  accountTabLabels,
  amendmentTabByStatus,
  answerOptionTabByStatus,
  lifecycleTabByStatus,
  statusFromLegacyTab,
} from './profileTabs';
import { ProfileAccountTabs } from './ProfileAccountTabs';
import { ProfileMarketChangesTabs } from './ProfileMarketChangesTabs';
import { ProfileMarketsTabs } from './ProfileMarketsTabs';
import type { Location } from 'react-router';
import type { CreateMarketResponse, PrivateProfile } from '../../api/types';

// Set by the create page after a proposal.
interface ProfileLocationState {
  proposedMarket?: Pick<CreateMarketResponse, 'id' | 'questionTitle'>;
  marketCreationCost?: number | null;
}

const Profile = () => {
  const { username } = useAuth();
  // useLocation is untyped (state: any); the cast names what Create passes. A direct visit has state null.
  const location = useLocation() as Location<ProfileLocationState | null>;
  // With usePrivateProfile set, the hook fetches the private profile, so userData is read as one below.
  const { userData, userLoading, userError } = useUserData(username, true);

  const defaultTab = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab') || 'Proposed Markets';
    return LEGACY_ACCOUNT_TAB[tab] || tab;
  }, [location.search]);

  if (userLoading) {
    return <LoadingSpinner label='Loading profile' />;
  }

  if (userError) {
    return <ErrorMessage message={`Error loading user data: ${userError}`} />;
  }

  const proposedMarket = location.state?.proposedMarket;
  const marketCreationCost = location.state?.marketCreationCost;
  const isActiveModerator =
    String(userData?.usertype || '').toUpperCase() === 'MODERATOR' &&
    String((userData as PrivateProfile | null)?.moderatorStatus || '').toLowerCase() === 'active';
  const defaultMarketStatus = statusFromLegacyTab(defaultTab, lifecycleTabByStatus) || 'proposed';
  const accountDefaultTab = accountTabLabels.includes(defaultTab) ? defaultTab : 'Details';
  const defaultChangeStatus = statusFromLegacyTab(defaultTab, answerOptionTabByStatus) ||
    statusFromLegacyTab(defaultTab, amendmentTabByStatus) ||
    'pending';
  const resolvedDefaultTab = (() => {
    if (!isActiveModerator) {
      return 'Account';
    }
    if (statusFromLegacyTab(defaultTab, lifecycleTabByStatus)) {
      return 'Markets';
    }
    if (
      statusFromLegacyTab(defaultTab, amendmentTabByStatus) ||
      statusFromLegacyTab(defaultTab, answerOptionTabByStatus)
    ) {
      return 'Market changes';
    }
    if (accountTabLabels.includes(defaultTab)) {
      return 'Account';
    }
    return 'Markets';
  })();

  const profileTabs = [
    {
      label: 'Account',
      content: (
        <ProfileAccountTabs
          // The profile route is for signed-in players, whose profile has loaded by now.
          username={username!}
          userData={userData as PrivateProfile}
          defaultTab={accountDefaultTab}
        />
      ),
    },
    ...(isActiveModerator ? [
      {
        label: 'Markets',
        content: <ProfileMarketsTabs defaultStatus={defaultMarketStatus} />,
      },
      {
        label: 'Market changes',
        content: (
          <ProfileMarketChangesTabs
            defaultMarketType='grouped'
            defaultStatus={defaultChangeStatus}
          />
        ),
      },
    ] : []),
  ];

  return (
    <div className='min-w-0 space-y-6'>
      <ProfileHeader
        userData={userData}
        actions={
          <Link to={`/user/${username}`} className='btn btn-secondary btn-sm'>
            View public profile
          </Link>
        }
      />

      {isActiveModerator && proposedMarket && (
        <InlineAlert tone='success'>
          <span className='font-semibold'>Market proposed: {proposedMarket.questionTitle}.</span> It is awaiting admin review (#{proposedMarket.id}).
          {marketCreationCost !== undefined && marketCreationCost !== null && <> The proposal cost {marketCreationCost} credits.</>}
        </InlineAlert>
      )}

      {profileTabs.length > 1 ? (
        <SiteTabs tabs={profileTabs} defaultTab={resolvedDefaultTab} label='Profile sections' />
      ) : (
        profileTabs[0].content
      )}
    </div>
  );
};

export default Profile;
