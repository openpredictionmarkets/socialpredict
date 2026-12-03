import React from 'react';
import Icon from './Icon';
import { formatNumber, formatProbability } from '../../utils/format';

export const Coin = ({ className = '' }) => <Icon name='coin' size={16} className={`text-warning ${className}`} />;

// Credits with the coin glyph; screen readers hear "1,240 credits".
export const CoinAmount = ({ value, compact = false, signed = false, className = '' }) => (
  <span className={`inline-flex items-center gap-1 tabular ${className}`}>
    <Coin />
    <span>{formatNumber(value, { compact, signed })}</span>
    <span className='sr-only'> credits</span>
  </span>
);

// Point change with arrow + sign + color; neutral when flat.
export const Delta = ({ points, className = '' }) => {
  if (points === null || points === undefined || Number.isNaN(points)) return null;
  if (points === 0) {
    return <span className={`text-caption text-fg-muted tabular ${className}`}>0 pts</span>;
  }
  const up = points > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-caption font-semibold tabular ${up ? 'text-yes' : 'text-no'} ${className}`}>
      <span aria-hidden='true'>{up ? '▲' : '▼'}</span>
      <span className='sr-only'>{up ? 'up' : 'down'}</span>
      {Math.abs(points)} pts
    </span>
  );
};

// Two-segment Yes/No bar, always labelled in text by the caller.
export const SplitBar = ({ probability, className = '' }) => {
  const p = Math.min(1, Math.max(0, Number(probability) || 0));
  return (
    <div className={`flex h-1.5 w-full gap-0.5 ${className}`} aria-hidden='true'>
      <div className='rounded-l-xs bg-yes' style={{ width: `${p * 100}%` }} />
      <div className='flex-1 rounded-r-xs bg-no' />
    </div>
  );
};

export const Probability = ({ value, open = true, size = 'lg', className = '' }) => {
  const sizes = { hero: 'text-num-hero font-bold', lg: 'text-num-lg font-bold', md: 'text-body font-semibold' };
  return <span className={`${sizes[size]} tabular text-fg ${className}`}>{formatProbability(value, { open })}</span>;
};

// Full class names so Tailwind keeps them.
export const CHIP_CLASS = {
  yes: 'chip chip-yes',
  no: 'chip chip-no',
  neutral: 'chip chip-neutral',
  warning: 'chip chip-warning',
  info: 'chip chip-info',
  accent: 'chip chip-accent',
};

export const statusFor = (market, now = new Date()) => {
  if (!market) return { label: 'Unknown', tone: 'neutral' };
  if (market.isResolved) {
    const r = String(market.resolutionResult || '').toUpperCase();
    if (r === 'YES') return { label: `Resolved ${market.yesLabel && market.yesLabel !== 'YES' ? market.yesLabel : 'Yes'}`, tone: 'yes' };
    if (r === 'NO') return { label: `Resolved ${market.noLabel && market.noLabel !== 'NO' ? market.noLabel : 'No'}`, tone: 'no' };
    return { label: 'Resolved N/A', tone: 'neutral' };
  }
  const close = market.resolutionDateTime ? new Date(market.resolutionDateTime) : null;
  if (close && close <= now) return { label: 'Closed', tone: 'neutral' };
  if (close && close.getTime() - now.getTime() < 3 * 24 * 3600 * 1000) return { label: 'Closing soon', tone: 'warning' };
  return { label: 'Open', tone: 'open' };
};

export const StatusChip = ({ market, className = '' }) => {
  const { label, tone } = statusFor(market);
  if (tone === 'open') return null;
  return <span className={`${CHIP_CLASS[tone] || CHIP_CLASS.neutral} ${className}`}>{label}</span>;
};

export const Avatar = ({ emoji, name, size = 24, className = '' }) => (
  <span
    className={`inline-flex shrink-0 items-center justify-center rounded-full bg-surface-3 ${className}`}
    style={{ width: size, height: size, fontSize: size * 0.58 }}
    aria-hidden='true'
    title={name}
  >
    {emoji || (name ? name.slice(0, 1).toUpperCase() : '?')}
  </span>
);
