import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon';
import BrandMark from './BrandMark';
import Balance from './Balance';
import ThemeSwitcher from './ThemeSwitcher';
import LoginModalButton from '../modals/login/LoginModalClick';
import useNavigation from './useNavigation';

export const isActivePath = (item, location) => {
  if (item.to.includes('?')) return `${location.pathname}${location.search}` === item.to;
  if (item.exact) return location.pathname === item.to;
  return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
};

const Badge = ({ value }) =>
  value ? (
    <span className='chip chip-accent tabular lg:ml-auto' aria-label={`${value} pending`}>
      {value > 99 ? '99+' : value}
    </span>
  ) : null;

// Rail (md) shows the label under the icon; full sidebar (lg) shows it inline.
const NavItem = ({ item, onClick }) => {
  const location = useLocation();
  const active = isActivePath(item, location);
  return (
    <li>
      <Link
        to={item.to}
        onClick={onClick}
        aria-current={active ? 'page' : undefined}
        className={`group relative flex flex-col items-center gap-1 rounded-md px-1 py-2 text-micro font-medium transition-colors duration-fast
          lg:flex-row lg:gap-3 lg:px-3 lg:py-2 lg:text-body-sm
          ${active ? 'bg-accent-subtle text-fg' : 'text-fg-secondary hover:bg-surface-2 hover:text-fg'}`}
      >
        <span
          aria-hidden='true'
          className={`absolute left-0 top-2 bottom-2 w-0.5 rounded-full ${active ? 'bg-accent' : 'bg-transparent'} -ml-2 lg:-ml-3`}
        />
        <Icon name={item.icon} className={active ? 'text-accent-fg' : 'text-fg-muted group-hover:text-fg'} />
        <span className='text-center leading-tight lg:text-left'>{item.label}</span>
        <Badge value={item.badge} />
      </Link>
    </li>
  );
};

const NavGroup = ({ label, items }) =>
  items.length > 0 && (
    <div className='mt-5 first:mt-0'>
      {label && <p className='mb-1.5 hidden px-3 text-micro font-semibold text-fg-muted lg:block'>{label}</p>}
      <ul className='space-y-0.5'>
        {items.map((item) => (
          <NavItem key={item.to} item={item} />
        ))}
      </ul>
    </div>
  );

const Sidebar = () => {
  const { primary, admin, isLoggedIn, username, usertype, changePasswordNeeded, logout } = useNavigation();
  const showBalance = isLoggedIn && usertype !== 'ADMIN' && !changePasswordNeeded;

  return (
    <aside
      className='sticky top-0 z-sidebar hidden h-dvh w-rail shrink-0 flex-col border-r border-border-subtle bg-surface-1 md:flex lg:w-sidebar'
      aria-label='Sidebar'
    >
      <div className='flex h-16 items-center justify-center px-3 lg:justify-start lg:px-5'>
        <BrandMark showWordmark={false} className='lg:hidden' />
        <BrandMark className='hidden lg:inline-flex' />
      </div>

      {showBalance && (
        <div className='mx-3 mb-3 hidden rounded-md border border-border-subtle px-3 py-2.5 lg:block'>
          <p className='text-micro font-medium text-fg-muted'>Balance</p>
          <Balance username={username} className='mt-0.5 text-num-lg' />
        </div>
      )}

      <nav className='min-h-0 flex-1 overflow-y-auto px-2 py-2 lg:px-3' aria-label='Primary'>
        <NavGroup items={primary} />
        <NavGroup label={usertype === 'ADMIN' ? 'Administration' : 'Moderation'} items={admin} />
      </nav>

      <div className='space-y-3 border-t border-border-subtle p-2 lg:p-3'>
        <ThemeSwitcher compact className='flex justify-center lg:hidden' />
        <ThemeSwitcher className='hidden lg:block' />
        {isLoggedIn ? (
          <div className='flex flex-col items-center gap-1 lg:flex-row lg:justify-between'>
            <Link
              to={usertype === 'ADMIN' ? '/admin' : '/profile'}
              className='hidden min-w-0 truncate rounded-sm text-body-sm font-medium text-fg-secondary hover:text-fg lg:block'
            >
              @{username}
            </Link>
            <button
              type='button'
              onClick={logout}
              className='inline-flex h-9 items-center gap-2 rounded-md px-2 text-body-sm text-fg-muted hover:bg-surface-2 hover:text-fg'
            >
              <Icon name='logout' size={18} />
              <span className='sr-only lg:not-sr-only'>Log out</span>
            </button>
          </div>
        ) : (
          <LoginModalButton className='btn btn-primary w-full' />
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
