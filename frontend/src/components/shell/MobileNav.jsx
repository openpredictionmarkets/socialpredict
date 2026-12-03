import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon';
import Dialog from '../ui/Dialog';
import BrandMark from './BrandMark';
import Balance from './Balance';
import ThemeSwitcher from './ThemeSwitcher';
import LoginModalButton from '../modals/login/LoginModalClick';
import useNavigation from './useNavigation';
import { isActivePath } from './Sidebar';

export const MobileTopBar = () => {
  const { isLoggedIn, username, usertype, changePasswordNeeded } = useNavigation();
  const showBalance = isLoggedIn && usertype !== 'ADMIN' && !changePasswordNeeded;
  return (
    <header className='sticky top-0 z-nav flex h-14 items-center justify-between gap-3 border-b border-border-subtle bg-canvas px-4 md:hidden'>
      <BrandMark />
      {showBalance ? (
        <Balance username={username} className='h-10 px-2' />
      ) : (
        !isLoggedIn && <LoginModalButton className='btn btn-primary btn-sm' />
      )}
    </header>
  );
};

const TabLink = ({ item }) => {
  const location = useLocation();
  const active = isActivePath(item, location);
  return (
    <li className='min-w-0 flex-1'>
      <Link
        to={item.to}
        aria-current={active ? 'page' : undefined}
        className={`relative flex h-16 flex-col items-center justify-center gap-1 text-micro font-medium ${active ? 'text-fg' : 'text-fg-muted'}`}
      >
        <span aria-hidden='true' className={`absolute inset-x-5 top-0 h-0.5 rounded-b-full ${active ? 'bg-accent' : ''}`} />
        <Icon name={item.icon} size={22} className={active ? 'text-accent-fg' : ''} />
        {item.shortLabel ? (
          <>
            <span aria-hidden='true' className='max-w-full truncate px-1'>{item.shortLabel}</span>
            <span className='sr-only'>{item.label}</span>
          </>
        ) : (
          <span className='max-w-full truncate px-1'>{item.label}</span>
        )}
        {item.badge ? <span className='absolute right-[22%] top-2 h-2 w-2 rounded-full bg-accent' aria-label={`${item.badge} pending`} /> : null}
      </Link>
    </li>
  );
};

export const MobileBottomNav = ({ hidden = false }) => {
  const nav = useNavigation();
  const { primary, admin, mobileTabs, isLoggedIn, username, logout } = nav;
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname, location.search]);

  const tabPaths = new Set(mobileTabs.map((t) => t.to));
  const overflow = [...primary, ...admin].filter((item) => !tabPaths.has(item.to));

  return (
    <>
      {!hidden && (
        <nav
          aria-label='Primary'
          className='fixed inset-x-0 bottom-0 z-nav border-t border-border-subtle bg-surface-1 pb-safe md:hidden'
        >
          <ul className='flex'>
            {mobileTabs.map((item) => (
              <TabLink key={item.to} item={item} />
            ))}
            <li className='flex-1'>
              <button
                type='button'
                onClick={() => setMoreOpen(true)}
                aria-haspopup='dialog'
                aria-expanded={moreOpen}
                className='flex h-16 w-full flex-col items-center justify-center gap-1 text-micro font-medium text-fg-muted'
              >
                <Icon name='menu' size={22} />
                More
              </button>
            </li>
          </ul>
        </nav>
      )}

      <Dialog open={moreOpen} onClose={() => setMoreOpen(false)} title='More' variant='sheet' size='sm'>
        {overflow.length > 0 && (
          <ul className='-mx-2 mb-4'>
            {overflow.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className='flex h-12 items-center gap-3 rounded-md px-2 text-body text-fg hover:bg-surface-2'
                >
                  <Icon name={item.icon} className='text-fg-muted' />
                  <span className='flex-1'>{item.label}</span>
                  {item.badge ? <span className='chip chip-accent tabular'>{item.badge}</span> : null}
                  <Icon name='chevronRight' size={18} className='text-fg-muted' />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className='field-label'>Theme</p>
        <ThemeSwitcher />
        <div className='mt-5 border-t border-border-subtle pt-4'>
          {isLoggedIn ? (
            <div className='flex items-center justify-between gap-3'>
              <span className='min-w-0 truncate text-body-sm text-fg-secondary'>Signed in as @{username}</span>
              <button type='button' onClick={logout} className='btn btn-secondary'>
                <Icon name='logout' size={18} />
                Log out
              </button>
            </div>
          ) : (
            <LoginModalButton className='btn btn-primary w-full' />
          )}
        </div>
      </Dialog>
    </>
  );
};
