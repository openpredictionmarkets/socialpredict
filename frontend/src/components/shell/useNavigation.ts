import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../helpers/AuthContent';
import useFrontendConfig from '../../hooks/useFrontendConfig';
import { getPendingAdminReviewCounts, totalPendingReviewCount } from '../../api/adminReviewCountsApi';
import type { PendingAdminReviewCounts } from '../../api/adminReviewCountsApi';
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

const usePendingReviewCount = ({ isLoggedIn, usertype, token, changePasswordNeeded }: ReviewCountInput) => {
  const location = useLocation();
  const [count, setCount] = useState(0);
  const reviewPageOwnsCounts =
    usertype === 'ADMIN' && (location.pathname === '/admin' || location.pathname.startsWith('/admin/markets'));

  useEffect(() => {
    const onCounts = (event: Event) => setCount(totalPendingReviewCount((event as CustomEvent<PendingAdminReviewCounts>).detail));
    window.addEventListener('socialpredict:admin-review-counts', onCounts);
    return () => window.removeEventListener('socialpredict:admin-review-counts', onCounts);
  }, []);

  useEffect(() => {
    if (reviewPageOwnsCounts) return undefined;
    if (!isLoggedIn || usertype !== 'ADMIN' || !token || changePasswordNeeded) {
      setCount(0);
      return undefined;
    }
    let ignore = false;
    const load = async () => {
      try {
        const counts = await getPendingAdminReviewCounts({ token });
        if (!ignore) setCount(totalPendingReviewCount(counts));
      } catch {
        if (!ignore) setCount(0);
      }
    };
    load();
    const id = window.setInterval(load, 60000);
    return () => {
      ignore = true;
      window.clearInterval(id);
    };
  }, [isLoggedIn, usertype, token, changePasswordNeeded, reviewPageOwnsCounts]);

  return count;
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
