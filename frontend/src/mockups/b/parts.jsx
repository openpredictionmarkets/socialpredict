import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../helpers/AuthContent';
import useUserCredit from '../../components/utils/userFinanceTools/FetchUserCredit';
import { Glyph, ThemeFlip } from '../kit';
import { pct } from '../data';

export const FONT_B = { fontFamily: '"Archivo Variable", ui-sans-serif, system-ui, sans-serif' };
// Condensed display cut of Archivo (variable width axis).
export const DISPLAY = { fontStretch: '68%' };

export const Move = ({ value, size = 'text-[14px]' }) => {
  if (value === null || value === undefined) return <span className={`${size} text-fg-muted`}>—</span>;
  if (value === 0) return <span className={`${size} font-semibold tabular-nums text-fg-muted`}>±0</span>;
  return (
    <span className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${size} ${value > 0 ? 'text-yes' : 'text-no'}`}>
      <Glyph name={value > 0 ? 'arrowUp' : 'arrowDown'} size={13} stroke={2.75} />
      {Math.abs(value)}
    </span>
  );
};

// Yes/No split bar: the Yes share fills from the left.
export const Split = ({ p, className = 'h-1.5' }) => (
  <div className={`flex overflow-hidden rounded-full bg-no/70 ${className}`} aria-hidden='true'>
    <div className='bg-yes' style={{ width: `${Math.round(p * 100)}%` }} />
    <div className='w-[2px] bg-canvas' />
  </div>
);

export const Ticker = ({ base, items }) => {
  if (!items.length) return <div className='h-10 border-b border-border-subtle' />;
  const row = (hidden) => (
    <ul className='flex shrink-0 items-center' aria-hidden={hidden || undefined}>
      {items.map(({ card, delta }) => (
        <li key={card.id} className='flex items-center'>
          <Link to={`${base}/markets/${card.marketId}`} tabIndex={hidden ? -1 : undefined} className='flex items-center gap-2 px-5 text-[13px] hover:text-fg'>
            <span className='max-w-[260px] truncate font-medium text-fg-secondary'>{card.title.replace(/^Will (the )?/, '').replace(/\?$/, '')}</span>
            <span className='font-bold tabular-nums text-fg'>{pct(card.p)}</span>
            <Move value={delta} size='text-[12px]' />
          </Link>
          <span className='h-3 w-px bg-border-subtle' aria-hidden='true' />
        </li>
      ))}
    </ul>
  );
  return (
    <div className='group relative flex h-10 items-center overflow-hidden border-b border-border-subtle bg-surface-1' aria-label='Market ticker'>
      <span className='z-10 flex h-full shrink-0 items-center gap-1.5 bg-accent px-3 text-[12px] font-bold uppercase tracking-[0.08em] text-on-accent'>
        <span className='h-1.5 w-1.5 rounded-full bg-on-accent motion-safe:animate-pulse' aria-hidden='true' /> Live
      </span>
      <div className='flex motion-safe:animate-[ticker_70s_linear_infinite] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]'>
        {row(false)}
        {row(true)}
      </div>
      <style>{'@keyframes ticker{from{transform:translateX(0)}to{transform:translateX(-50%)}}'}</style>
    </div>
  );
};

const Balance = ({ username }) => {
  const { userCredit } = useUserCredit(username);
  return (
    <Link to='/profile' className='hidden flex-col items-end leading-none md:flex'>
      <span className='text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-muted'>Balance</span>
      <span className='mt-1 text-[17px] font-bold tabular-nums text-fg'>{userCredit === null || userCredit === undefined ? '—' : Number(userCredit).toLocaleString('en')}</span>
    </Link>
  );
};

export const HeaderB = ({ base, onSearch }) => {
  const { isLoggedIn, username } = useAuth();
  const link = 'hidden px-3 text-[15px] font-semibold text-fg-secondary hover:text-fg lg:inline-flex';
  return (
    <header className='sticky top-0 z-nav border-b border-border-subtle bg-canvas'>
      <div className='mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-8'>
        <Link to={base} className='mr-4 flex items-baseline gap-0.5' aria-label='SocialPredict home'>
          <span className='text-[26px] font-black uppercase leading-none tracking-[-0.01em] text-fg' style={DISPLAY}>Social</span>
          <span className='text-[26px] font-black uppercase leading-none tracking-[-0.01em] text-accent' style={DISPLAY}>Predict</span>
        </Link>
        <nav aria-label='Primary' className='flex items-center'>
          <Link to={base} className={`${link} text-fg`}>Markets</Link>
          <Link to='/stats' className={link}>Leaderboard</Link>
          <Link to='/about' className={link}>How it works</Link>
        </nav>
        <div className='ml-auto flex items-center gap-2 sm:gap-4'>
          <button type='button' onClick={onSearch} aria-label='Search markets' className='inline-flex h-10 w-10 items-center justify-center rounded-lg text-fg-secondary hover:bg-surface-2 hover:text-fg'>
            <Glyph name='search' size={20} />
          </button>
          <ThemeFlip className='inline-flex h-10 w-10 items-center justify-center rounded-lg text-fg-secondary hover:bg-surface-2 hover:text-fg' />
          {isLoggedIn ? (
            <>
              <Balance username={username} />
              <Link to='/create' className='hidden h-10 items-center rounded-lg bg-fg px-4 text-[14px] font-bold text-canvas hover:opacity-90 sm:inline-flex'>New market</Link>
              <Link to='/profile' aria-label='Your profile' className='inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-[15px] font-black uppercase text-on-accent'>
                {String(username || '?').slice(0, 1)}
              </Link>
            </>
          ) : (
            <Link to='/login' className='inline-flex h-10 items-center rounded-lg bg-accent px-4 text-[14px] font-bold text-on-accent'>Log in</Link>
          )}
        </div>
      </div>
    </header>
  );
};

export const MobileBarB = ({ base }) => (
  <nav aria-label='Mobile' className='fixed inset-x-0 bottom-0 z-nav border-t border-border-subtle bg-canvas pb-[env(safe-area-inset-bottom)] md:hidden'>
    <ul className='grid grid-cols-4'>
      {[[base, 'Markets', 'grid'], ['/stats', 'Ranks', 'bars'], ['/create', 'Create', 'plus'], ['/profile', 'You', 'user']].map(([to, label, icon]) => (
        <li key={label}>
          <Link to={to} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-[0.06em] ${label === 'Markets' ? 'text-fg' : 'text-fg-muted'}`}>
            <Glyph name={icon} size={22} />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);
