import React, { useEffect, useState } from 'react';
import Icon from '../../ui/Icon';
import { Avatar, CHIP_CLASS, CoinAmount } from '../../ui/Market';
import { useAuth } from '../../../helpers/AuthContent';
import { API_URL } from '../../../config';
import { formatNumber } from '../../../utils/format';
import LoadingSpinner from '../../loaders/LoadingSpinner';
import LoginModalButton from '../../modals/login/LoginModalClick';

export const PERSONAL_LINK_KEYS = ['personalink1', 'personalink2', 'personalink3', 'personalink4'];

const displayHost = (href) => {
  try {
    const url = new URL(href);
    return `${url.host}${url.pathname === '/' ? '' : url.pathname}`;
  } catch {
    return href;
  }
};

export const PersonalLinks = ({ links = [], className = '' }) => {
  const list = links.filter(Boolean);
  if (!list.length) return <span className='text-fg-muted'>None added</span>;
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 ${className}`}>
      {list.map((href) => (
        <li key={href} className='min-w-0 max-w-full'>
          <a href={href} target='_blank' rel='noopener noreferrer' className='link inline-flex max-w-full items-center gap-1'>
            <span className='truncate'>{displayHost(href)}</span>
            <Icon name='external' size={14} className='shrink-0' />
            <span className='sr-only'>(opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
};

const useProfileStats = (username, token) => {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    if (!username || !token) {
      setStats(null);
      return undefined;
    }
    let live = true;
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API_URL}/v0/users/${username}/financial`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`${API_URL}/v0/portfolio/${username}`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`${API_URL}/v0/usercredit/${username}`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([fin, portfolio, credit]) => {
      if (!live) return;
      const f = (fin?.result ?? fin)?.financial;
      const items = (portfolio?.result ?? portfolio)?.portfolioItems;
      const spendable = (credit?.result ?? credit)?.credit;
      setStats({ financial: f || null, positions: Array.isArray(items) ? items.filter((it) => (Number(it.yesSharesOwned) || 0) + (Number(it.noSharesOwned) || 0) > 0).length : null, spendable: spendable ?? null });
    });
    return () => {
      live = false;
    };
  }, [username, token]);
  return stats;
};

const StatTile = ({ label, children, hint, tone = 'text-fg' }) => (
  <div className='min-w-0 rounded-2xl bg-surface-2 px-4 py-3'>
    <dt className='text-caption text-fg-muted'>{label}</dt>
    <dd className={`mt-0.5 truncate text-[1.25rem] font-bold tabular-nums ${tone}`}>{children}</dd>
    {hint && <dd className='truncate text-caption text-fg-muted'>{hint}</dd>}
  </div>
);

// Banner for the private profile and public user pages. Figures need a signed-in viewer.
export const ProfileHeader = ({ userData, eyebrow, actions }) => {
  const { token } = useAuth();
  const stats = useProfileStats(userData?.username, token);
  const f = stats?.financial;
  const profit = Number(f?.totalProfits);
  return (
    <header className='rounded-3xl border border-border-subtle bg-surface-1 p-5 sm:p-7'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
        <div className='flex min-w-0 items-center gap-4'>
          <Avatar emoji={userData?.personalEmoji} name={userData?.username} size={72} />
          <div className='min-w-0'>
            {eyebrow && <p className='eyebrow mb-1'>{eyebrow}</p>}
            <h1 className='page-title wrap-anywhere'>{userData?.displayname || userData?.username}</h1>
            <p className='mt-0.5 flex flex-wrap items-center gap-x-2 text-body-sm text-fg-muted'>
              <span>@{userData?.username}</span>
              {String(userData?.usertype || '').toUpperCase() === 'MODERATOR' && <span className={CHIP_CLASS.info}>Moderator</span>}
              {String(userData?.usertype || '').toUpperCase() === 'ADMIN' && <span className={CHIP_CLASS.accent || CHIP_CLASS.info}>Admin</span>}
            </p>
          </div>
        </div>
        {actions && <div className='flex shrink-0 gap-2'>{actions}</div>}
      </div>
      {token && <dl className='mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4'>
        <StatTile label='Balance' hint={stats?.spendable != null ? `${formatNumber(stats.spendable)} spendable` : null}>
          <CoinAmount value={Number(userData?.accountBalance ?? f?.accountBalance ?? 0)} />
        </StatTile>
        <StatTile label='In play'>{f ? <CoinAmount value={Number(f.amountInPlay) || 0} /> : '—'}</StatTile>
        <StatTile label='Total profit' tone={!f || !profit ? 'text-fg' : profit > 0 ? 'text-yes' : 'text-no'}>
          {f ? `${profit > 0 ? '+' : ''}${formatNumber(profit || 0)}` : '—'}
        </StatTile>
        <StatTile label='Positions'>{stats?.positions ?? '—'}</StatTile>
      </dl>}
    </header>
  );
};

// Shown in place of data that only logged-in players may see.
export const LoginGate = ({ what }) => (
  <div className='panel panel-pad flex flex-col items-center gap-3 py-10 text-center'>
    <Icon name='lock' size={24} className='text-fg-muted' />
    <div>
      <p className='text-body font-semibold text-fg'>Log in to see {what}</p>
      <p className='text-body-sm text-fg-muted'>Only logged-in players can see this.</p>
    </div>
    <LoginModalButton className='btn btn-secondary btn-sm'>Log in</LoginModalButton>
  </div>
);

export const PanelState = ({ loading, loadingLabel, error, empty, emptyText, children }) => {
  if (loading) return <LoadingSpinner label={loadingLabel || 'Loading'} />;
  if (error)
    return (
      <p role='alert' className='panel panel-pad text-center text-body-sm text-no'>
        {error}
      </p>
    );
  if (empty) return <p className='panel panel-pad py-10 text-center text-body-sm text-fg-muted'>{emptyText}</p>;
  return children;
};

// Range pager for client- or server-paged lists: "21–40 of 57".
export const RangePager = ({ label, start, count, total, hasPrevious, hasNext, onPrevious, onNext }) => {
  if (!total || (!hasPrevious && !hasNext)) return null;
  return (
    <nav aria-label={`${label} pages`} className='flex items-center justify-between gap-3'>
      <span className='text-caption text-fg-muted tabular'>
        {start + 1}–{start + count} of {total}
      </span>
      <div className='flex gap-2'>
        <button type='button' className='btn btn-secondary btn-sm' disabled={!hasPrevious} onClick={onPrevious}>
          <Icon name='chevronLeft' size={16} />
          Previous
        </button>
        <button type='button' className='btn btn-secondary btn-sm' disabled={!hasNext} onClick={onNext}>
          Next
          <Icon name='chevronRight' size={16} />
        </button>
      </div>
    </nav>
  );
};

export const StatGrid = ({ items }) => (
  <dl className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
    {items.map(({ label, value, hint }) => (
      <div key={label} className='rounded-2xl border border-border-subtle bg-surface-1 px-4 py-3'>
        <dt className='text-caption text-fg-muted'>{label}</dt>
        <dd className='mt-1 text-title-sm font-semibold text-fg tabular'>{value}</dd>
        {hint && <dd className='text-caption text-fg-muted'>{hint}</dd>}
      </div>
    ))}
  </dl>
);
