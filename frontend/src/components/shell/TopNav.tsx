import React, { useEffect, useRef, useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon';
import BrandMark from './BrandMark';
import ThemeSwitcher from './ThemeSwitcher';
import LoginModalButton from '../modals/login/LoginModalClick';
import useNavigation from './useNavigation';
import useUserCredit from '../utils/userFinanceTools/FetchUserCredit';
import { formatNumber } from '../../utils/format';
import type { NavItem } from './useNavigation';

type RouteLocation = ReturnType<typeof useLocation>;

export const isActivePath = (item: Pick<NavItem, 'to' | 'exact'>, location: Pick<RouteLocation, 'pathname' | 'search'>) => {
  if (item.to.includes('?')) return `${location.pathname}${location.search}` === item.to;
  if (item.exact) return location.pathname === item.to;
  return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
};

const BAR_LINKS = new Set(['/markets', '/stats', '/about', '/polls', '/notifications']);

const BalancePill = ({ username, className = '' }: { username: string | null | undefined; className?: string }) => {
  const { userCredit, loading } = useUserCredit(username);
  const known = !loading && userCredit !== null && userCredit !== undefined;
  return (
    <Link
      to='/profile'
      className={`items-center gap-2 rounded-full border border-border-subtle px-3.5 py-2 text-body-sm font-semibold text-fg transition-colors hover:border-border-strong ${className}`}
      aria-label={known ? `Balance: ${userCredit} credits` : 'Your balance'}
    >
      <span className='inline-flex h-5 w-5 items-center justify-center rounded-full bg-warning/20 text-warning' aria-hidden='true'>
        <Icon name='coin' size={14} strokeWidth={2} />
      </span>
      {known ? <span className='tabular'>{formatNumber(userCredit)}</span> : <span className='h-4 w-10 animate-pulse rounded-xs bg-surface-3' aria-hidden='true' />}
    </Link>
  );
};

const SearchPill = () => {
  const history = useHistory();
  const location = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const urlQuery = new URLSearchParams(location.search).get('q') || '';
  const [value, setValue] = useState(urlQuery);

  useEffect(() => setValue(urlQuery), [urlQuery]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Inside a topic the search stays scoped to it; anywhere else it searches every market.
  const searchBase = location.pathname.startsWith('/markets/topic/') ? location.pathname : '/markets';
  const go = (q: string, replace = false) => {
    const target = q.trim() ? `${searchBase}?q=${encodeURIComponent(q.trim())}` : searchBase;
    (replace ? history.replace : history.push)(target);
  };

  return (
    <form
      role='search'
      className='relative hidden max-w-[560px] flex-1 md:block'
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
      }}
    >
      <label htmlFor='global-search' className='sr-only'>Search markets</label>
      <Icon name='search' size={18} className='pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted' />
      <input
        ref={inputRef}
        id='global-search'
        type='search'
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          // On the markets page results follow the typing; elsewhere Enter takes you there.
          if (location.pathname === searchBase) go(e.target.value, true);
        }}
        placeholder='Search markets'
        autoComplete='off'
        className='h-11 w-full rounded-full border border-transparent bg-surface-2 pl-11 pr-12 text-body-sm text-fg placeholder:text-fg-muted transition-colors focus:border-border-strong focus:bg-surface-1 focus:outline-none'
      />
      <kbd className='pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-xs border border-border-subtle px-1.5 font-sans text-micro text-fg-muted' aria-hidden='true'>/</kbd>
    </form>
  );
};

const MenuLink = ({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) => (
  <li>
    <Link to={item.to} onClick={onNavigate} className='flex h-11 items-center gap-3 rounded-md px-3 text-body-sm text-fg hover:bg-surface-2'>
      <Icon name={item.icon} size={18} className='text-fg-muted' />
      <span className='flex-1'>{item.label}</span>
      {item.badge ? <span className='chip chip-accent tabular' aria-label={`${item.badge} pending`}>{item.badge > 99 ? '99+' : item.badge}</span> : null}
    </Link>
  </li>
);

// Account and overflow menu: profile, governance tools, theme, sign out. On phones it also carries
// the destinations that are not in the bottom bar, and on tablets the ones the top bar hides.
const AccountMenu = () => {
  const nav = useNavigation();
  const { isLoggedIn, username, usertype, primary, admin, mobileTabs, logout, changePasswordNeeded, pendingReviewCount } = nav;
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return undefined;
    panelRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!panelRef.current?.contains(e.target as Node) && !buttonRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const tabPaths = new Set(mobileTabs.map((t) => t.to));
  const phoneOnly = primary.filter((item) => !tabPaths.has(item.to) && item.to !== '/profile');
  // Between the phone tab bar and the desktop bar links, the menu carries the bar destinations.
  const tabletOnly = primary.filter((item) => BAR_LINKS.has(item.to) || item.to === '/');
  const close = () => setOpen(false);
  const isAdmin = usertype === 'ADMIN';

  return (
    <div className='relative'>
      <button
        ref={buttonRef}
        type='button'
        onClick={() => setOpen((o) => !o)}
        aria-controls='account-panel'
        aria-expanded={open}
        aria-label={isLoggedIn ? `Account menu for ${username}` : 'Menu'}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full text-body-sm font-bold uppercase transition-colors ${
          isLoggedIn ? 'bg-surface-3 text-fg hover:bg-border-subtle' : 'text-fg-secondary hover:bg-surface-2 hover:text-fg'
        }`}
      >
        {isLoggedIn ? String(username || '?').slice(0, 1) : <Icon name='menu' size={20} />}
        {pendingReviewCount > 0 && <span className='absolute right-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-canvas bg-accent' aria-hidden='true' />}
      </button>
      {open && (
        <div
          id='account-panel'
          ref={panelRef}
          className='absolute right-0 top-[calc(100%+8px)] z-popover w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-border-subtle bg-surface-1 p-2 shadow-overlay'
        >
          {isLoggedIn && (
            <div className='flex items-center gap-3 border-b border-border-subtle px-3 pb-3 pt-2'>
              <span className='inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent text-body-sm font-bold uppercase text-on-accent' aria-hidden='true'>
                {String(username || '?').slice(0, 1)}
              </span>
              <div className='min-w-0'>
                <p className='truncate text-body-sm font-semibold text-fg'>@{username}</p>
                <p className='text-caption text-fg-muted'>{isAdmin ? 'Administrator' : usertype === 'MODERATOR' ? 'Moderator' : 'Member'}</p>
              </div>
            </div>
          )}
          <ul className='py-1'>
            {isLoggedIn && !isAdmin && !changePasswordNeeded && <MenuLink item={{ to: '/profile', label: 'Profile', icon: 'user' }} onNavigate={close} />}
            {isAdmin && <MenuLink item={{ to: '/admin', label: 'Admin dashboard', icon: 'layers' }} onNavigate={close} />}
            {admin.map((item) => <MenuLink key={item.to} item={item} onNavigate={close} />)}
            {isLoggedIn && !changePasswordNeeded && <MenuLink item={{ to: '/changepassword', label: 'Change password', icon: 'lock' }} onNavigate={close} />}
          </ul>
          {phoneOnly.length > 0 && (
            <ul className='border-t border-border-subtle py-1 md:hidden'>
              {phoneOnly.map((item) => <MenuLink key={item.to} item={item} onNavigate={close} />)}
            </ul>
          )}
          {tabletOnly.length > 0 && (
            <ul className='hidden border-t border-border-subtle py-1 md:block lg:hidden'>
              {tabletOnly.map((item) => <MenuLink key={item.to} item={item} onNavigate={close} />)}
            </ul>
          )}
          <div className='border-t border-border-subtle px-3 py-3'>
            <p className='mb-2 text-caption font-medium text-fg-muted'>Theme</p>
            <ThemeSwitcher />
          </div>
          <div className='border-t border-border-subtle px-1 pt-2'>
            {isLoggedIn ? (
              <button type='button' onClick={logout} className='flex h-11 w-full items-center gap-3 rounded-md px-2 text-body-sm text-fg hover:bg-surface-2'>
                <Icon name='logout' size={18} className='text-fg-muted' />
                Log out
              </button>
            ) : (
              <LoginModalButton className='btn btn-primary w-full' />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const TopNav = () => {
  const { primary, isLoggedIn, username, usertype, canCreateMarket, changePasswordNeeded } = useNavigation();
  const location = useLocation();
  const links = primary.filter((item) => BAR_LINKS.has(item.to));
  const showBalance = isLoggedIn && usertype !== 'ADMIN' && !changePasswordNeeded;

  return (
    <header className='sticky top-0 z-nav border-b border-border-subtle bg-canvas/95 backdrop-blur-sm supports-[backdrop-filter]:bg-canvas/85'>
      <div className='mx-auto flex h-16 max-w-content items-center gap-3 px-4 sm:h-[4.5rem] sm:px-6 lg:gap-8 lg:px-8'>
        <BrandMark />
        <SearchPill />
        <nav aria-label='Primary' className='ml-auto hidden items-center gap-1 lg:flex'>
          {links.map((item) => {
            const active = isActivePath(item, location);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full px-3 py-2 text-body-sm font-medium transition-colors ${active ? 'bg-surface-2 text-fg' : 'text-fg-secondary hover:text-fg'}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className='ml-auto flex items-center gap-2 lg:ml-0'>
          {showBalance && <BalancePill username={username} className='inline-flex' />}
          {canCreateMarket && (
            <Link to='/create' className='hidden h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-body-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover sm:inline-flex'>
              <Icon name='plus' size={16} strokeWidth={2.25} />
              Create
            </Link>
          )}
          {!isLoggedIn && <LoginModalButton className='hidden h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-body-sm font-semibold text-on-accent hover:bg-accent-hover sm:inline-flex' />}
          <AccountMenu />
        </div>
      </div>
    </header>
  );
};

export const BottomTabs = () => {
  const { mobileTabs, canCreateMarket, isLoggedIn } = useNavigation();
  const location = useLocation();
  const tabs = mobileTabs.slice(0, 5);
  return (
    <nav aria-label='Primary' className='fixed inset-x-0 bottom-0 z-nav border-t border-border-subtle bg-canvas pb-safe md:hidden'>
      <ul className='flex'>
        {tabs.map((item) => {
          const active = isActivePath(item, location);
          const primaryAction = item.to === '/create' && canCreateMarket;
          return (
            <li key={item.to} className='min-w-0 flex-1'>
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-micro font-medium ${active ? 'text-fg' : 'text-fg-muted'}`}
              >
                {primaryAction ? (
                  <span className='inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent text-on-accent' aria-hidden='true'>
                    <Icon name='plus' size={20} strokeWidth={2.25} />
                  </span>
                ) : (
                  <Icon name={item.icon} size={22} />
                )}
                <span className={primaryAction ? 'sr-only' : 'max-w-full truncate px-1'} aria-hidden={item.shortLabel ? 'true' : undefined}>
                  {item.shortLabel || item.label}
                </span>
                {item.shortLabel && <span className='sr-only'>{item.label}</span>}
                {item.badge ? <span className='absolute right-[24%] top-2.5 h-2 w-2 rounded-full bg-accent' aria-label={`${item.badge} pending`} /> : null}
              </Link>
            </li>
          );
        })}
        {!isLoggedIn && (
          <li className='min-w-0 flex-1'>
            <LoginModalButton className='flex h-16 w-full flex-col items-center justify-center gap-1 text-micro font-medium text-fg-muted [&>svg]:h-[22px] [&>svg]:w-[22px]' />
          </li>
        )}
      </ul>
    </nav>
  );
};

export default TopNav;
