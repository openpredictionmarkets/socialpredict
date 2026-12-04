import { useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../helpers/AuthContent';
import useFrontendConfig from '../../hooks/useFrontendConfig';
import { reviewCountsQuery, totalPendingReviewCount } from '../../api/adminReviewCountsApi';
import type { AuthContextValue } from '../../helpers/AuthContent';

export interface NavItem {
  to: string;
  label: string;
  icon: string;
  exact?: boolean;
  shortLabel?: string;
  badge?: number;
}

type ReviewCountInput = Pick<AuthContextValue, 'isLoggedIn' | 'usertype' | 'token' | 'changePasswordNeeded'>;

// The review page polls the counts itself; elsewhere the nav does. Both read the same cached query.
const usePendingReviewCount = ({ isLoggedIn, usertype, token, changePasswordNeeded }: ReviewCountInput) => {
  const location = useLocation();
  const isAdmin = isLoggedIn && usertype === 'ADMIN' && !changePasswordNeeded;
  const reviewPageOwnsCounts =
    usertype === 'ADMIN' && (location.pathname === '/admin' || location.pathname.startsWith('/admin/markets'));
  const query = useQuery(reviewCountsQuery(token, isAdmin && !reviewPageOwnsCounts));
  return isAdmin && token && !query.isError ? totalPendingReviewCount(query.data) : 0;
};

/**
 * Navigation model shared by the desktop sidebar and the mobile bar.
 * primary: main destinations; admin: governance tools; mobileTabs: the ≤5 bottom-bar slots.
 */
const useNavigation = () => {
  const auth = useAuth();
  const { isLoggedIn, token, usertype, moderatorStatus, changePasswordNeeded } = auth;
  const { frontendConfig } = useFrontendConfig();
  const pendingReviewCount = usePendingReviewCount({ isLoggedIn, usertype, token, changePasswordNeeded });

  const isModeratorMode = frontendConfig?.game?.mode === 'moderator';
  const isActiveModerator = usertype === 'MODERATOR' && moderatorStatus === 'active';
  const isSuspendedModerator = usertype === 'MODERATOR' && moderatorStatus === 'suspended';
  const isAdmin = usertype === 'ADMIN';
  const canCreateMarket =
    isLoggedIn && !isAdmin && !changePasswordNeeded && !isSuspendedModerator && (!isModeratorMode || isActiveModerator);

  const home: NavItem = { to: '/', label: 'Home', icon: 'home', exact: true };
  const markets: NavItem = { to: '/markets', label: 'Markets', icon: 'markets' };
  const polls: NavItem = { to: '/polls', label: 'Polls', icon: 'poll' };
  const stats: NavItem = { to: '/stats', label: isAdmin ? 'System stats' : 'Stats', shortLabel: isAdmin ? 'Stats' : undefined, icon: 'stats' };
  const about: NavItem = { to: '/about', label: 'About', icon: 'info' };
  const create: NavItem = { to: '/create', label: 'Create', icon: 'plus' };
  const profile: NavItem = { to: '/profile', label: 'Profile', icon: 'user' };
  const notifications: NavItem = { to: '/notifications', label: 'Notifications', icon: 'bell' };

  if (isLoggedIn && changePasswordNeeded) {
    const changePassword: NavItem = { to: '/changepassword', label: 'Change password', icon: 'lock' };
    return { ...auth, primary: [changePassword], admin: [], mobileTabs: [changePassword], canCreateMarket: false, pendingReviewCount };
  }

  if (isAdmin) {
    const admin: NavItem[] = [
      { to: '/admin/markets/review', label: 'Review markets', shortLabel: 'Reviews', icon: 'shield', badge: pendingReviewCount },
      { to: '/admin/users', label: 'User governance', shortLabel: 'Users', icon: 'users' },
      { to: '/admin/cms', label: 'CMS', icon: 'settings' },
    ];
    return {
      ...auth,
      primary: [markets, stats, about],
      admin,
      mobileTabs: [admin[0], markets, stats],
      canCreateMarket,
      pendingReviewCount,
    };
  }

  if (!isLoggedIn) {
    return { ...auth, primary: [home, markets, stats, about], admin: [], mobileTabs: [home, markets, stats], canCreateMarket, pendingReviewCount };
  }

  const primary = [home, markets, ...(canCreateMarket ? [create] : []), stats, profile, about];
  const admin: NavItem[] = isActiveModerator ? [{ to: '/profile?tab=Markets', label: 'My market reviews', icon: 'shield' }] : [];
  const mobileTabs = [home, markets, ...(canCreateMarket ? [create] : [stats]), profile];
  return { ...auth, primary, admin, mobileTabs, canCreateMarket, pendingReviewCount };
};

export default useNavigation;
