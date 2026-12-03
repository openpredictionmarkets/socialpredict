import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../helpers/AuthContent';
import useUserCredit from '../../components/utils/userFinanceTools/FetchUserCredit';
import { Glyph, ThemeFlip } from '../kit';
import { TOPICS } from '../data';

const Logo = ({ to }) => (
  <Link to={to} className='flex shrink-0 items-center gap-2.5' aria-label='SocialPredict home'>
    <span className='inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent text-[13px] font-bold tracking-tight text-on-accent' aria-hidden='true'>SP</span>
    <span className='hidden text-[19px] font-bold tracking-[-0.02em] text-fg sm:inline'>SocialPredict</span>
  </Link>
);

const Balance = ({ username }) => {
  const { userCredit } = useUserCredit(username);
  return (
    <Link to='/profile' className='hidden items-center gap-2 rounded-full border border-border-subtle px-3.5 py-2 text-[14px] font-semibold text-fg hover:border-border-strong md:inline-flex'>
      <span className='inline-flex h-5 w-5 items-center justify-center rounded-full bg-warning/20 text-warning'><Glyph name='coin' size={14} stroke={2} /></span>
      <span className='tabular-nums'>{userCredit === null || userCredit === undefined ? '—' : Number(userCredit).toLocaleString('en')}</span>
    </Link>
  );
};

export const TopicTabs = ({ base, topic, onTopic, sort, onSort }) => {
  const item = (active) => `relative shrink-0 py-3 text-[15px] font-medium transition-colors ${active ? 'text-fg after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-fg' : 'text-fg-muted hover:text-fg'}`;
  return (
    <nav aria-label='Topics' className='border-b border-border-subtle'>
      <div className='mx-auto flex max-w-[1320px] items-center gap-6 overflow-x-auto px-4 [scrollbar-width:none] sm:px-6'>
        {[['trending', 'Trending'], ['new', 'New'], ['closing', 'Closing soon']].map(([id, label]) => (
          <button key={id} type='button' onClick={() => { onSort(id); onTopic(null); }} className={item(sort === id && !topic)} aria-pressed={sort === id && !topic}>
            {id === 'trending' && <Glyph name='flame' size={15} className='-mt-0.5 mr-1.5 inline text-accent' />}
            {label}
          </button>
        ))}
        <span className='h-5 w-px shrink-0 bg-border-subtle' aria-hidden='true' />
        {Object.entries(TOPICS).map(([slug, t]) => (
          <button key={slug} type='button' onClick={() => onTopic(topic === slug ? null : slug)} className={item(topic === slug)} aria-pressed={topic === slug}>
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
};

const NavA = ({ base, query, onQuery, children }) => {
  const { isLoggedIn, username } = useAuth();
  return (
    <header className='sticky top-0 z-nav bg-canvas'>
      <div className='mx-auto flex h-16 max-w-[1320px] items-center gap-4 px-4 sm:h-[72px] sm:px-6 lg:gap-8'>
        <Logo to={base} />
        <label className='relative hidden max-w-[560px] flex-1 md:block'>
          <span className='sr-only'>Search markets</span>
          <Glyph name='search' size={18} className='pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted' />
          <input
            type='search'
            value={query}
            onChange={(e) => onQuery?.(e.target.value)}
            placeholder='Search markets'
            className='h-11 w-full rounded-full border border-transparent bg-surface-2 pl-11 pr-12 text-[15px] text-fg placeholder:text-fg-muted focus:border-border-strong focus:bg-surface-1 focus:outline-none'
          />
          <kbd className='absolute right-4 top-1/2 -translate-y-1/2 rounded-md border border-border-subtle px-1.5 text-[12px] text-fg-muted'>/</kbd>
        </label>
        <div className='ml-auto flex items-center gap-2 sm:gap-3'>
          <Link to='/about' className='hidden items-center gap-1.5 px-2 text-[15px] font-medium text-fg-secondary hover:text-fg lg:inline-flex'>
            <Glyph name='info' size={17} /> How it works
          </Link>
          <Link to='/stats' className='hidden px-2 text-[15px] font-medium text-fg-secondary hover:text-fg lg:inline-flex'>Leaderboard</Link>
          <ThemeFlip className='inline-flex h-10 w-10 items-center justify-center rounded-full text-fg-secondary hover:bg-surface-2 hover:text-fg' />
          {isLoggedIn ? (
            <>
              <Balance username={username} />
              <Link to='/create' className='hidden h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-[14px] font-semibold text-on-accent hover:bg-accent-hover sm:inline-flex'>
                <Glyph name='plus' size={16} stroke={2.25} /> Create
              </Link>
              <Link to='/profile' aria-label='Your profile' className='inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-3 text-[14px] font-bold uppercase text-fg'>
                {String(username || '?').slice(0, 1)}
              </Link>
            </>
          ) : (
            <>
              <Link to='/login' className='inline-flex h-10 items-center rounded-full px-4 text-[14px] font-semibold text-fg hover:bg-surface-2'>Log in</Link>
              <Link to='/login' className='inline-flex h-10 items-center rounded-full bg-accent px-4 text-[14px] font-semibold text-on-accent hover:bg-accent-hover'>Sign up</Link>
            </>
          )}
        </div>
      </div>
      {children}
    </header>
  );
};

export const BottomTabsA = ({ base }) => {
  const { pathname } = useLocation();
  const items = [
    { to: base, label: 'Markets', icon: 'grid' },
    { to: '/stats', label: 'Leaderboard', icon: 'bars' },
    { to: '/create', label: 'Create', icon: 'plus', primary: true },
    { to: base, label: 'Search', icon: 'search' },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ];
  return (
    <nav aria-label='Primary' className='fixed inset-x-0 bottom-0 z-nav border-t border-border-subtle bg-canvas pb-[env(safe-area-inset-bottom)] md:hidden'>
      <ul className='grid grid-cols-5'>
        {items.map((it) => (
          <li key={it.label}>
            <Link to={it.to} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${pathname === it.to && it.label === 'Markets' ? 'text-fg' : 'text-fg-muted'}`}>
              {it.primary ? (
                <span className='-mt-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent text-on-accent'><Glyph name='plus' size={20} stroke={2.25} /><span className='sr-only'>Create</span></span>
              ) : (
                <Glyph name={it.icon} size={22} />
              )}
              {!it.primary && it.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default NavA;
