import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import LoadingSpinner from '../loaders/LoadingSpinner';

export const UserLink = ({ username, className = '' }) => (
  <Link to={`/user/${username}`} className={`block truncate rounded-sm font-medium text-fg underline-offset-2 hover:underline ${className}`}>
    @{username}
  </Link>
);

export const OutcomeChip = ({ outcome, label }) => {
  const value = String(outcome || '').toUpperCase();
  const tone = value === 'YES' ? 'chip chip-yes' : value === 'NO' ? 'chip chip-no' : 'chip chip-neutral';
  return <span className={`${tone} max-w-full`}><span className='truncate'>{label || value || '—'}</span></span>;
};

// Plain semantic table; columns drop out at breakpoints via per-cell classes, so nothing scrolls sideways.
export const ActivityTable = ({ caption, columns, children }) => (
  <table className='w-full table-fixed border-collapse text-body-sm'>
    <caption className='sr-only'>{caption}</caption>
    <thead>
      <tr className='border-b border-border-subtle text-left text-caption text-fg-muted'>
        {columns.map((col) => (
          <th key={col.key} scope='col' className={`py-2 pr-3 font-medium last:pr-0 ${col.className || ''}`}>
            {col.label}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className='divide-y divide-border-subtle'>{children}</tbody>
  </table>
);

export const Cell = ({ className = '', children }) => <td className={`py-2.5 pr-3 align-middle last:pr-0 ${className}`}>{children}</td>;

export const Pager = ({ page, hasNext, onPage, label }) =>
  page > 0 || hasNext ? (
    <nav aria-label={`${label} pages`} className='flex items-center justify-between gap-3 pt-3'>
      <span className='text-caption text-fg-muted tabular'>Page {page + 1}</span>
      <div className='flex gap-2'>
        <button type='button' className='btn btn-secondary btn-sm' disabled={page === 0} onClick={() => onPage(page - 1)}>
          <Icon name='chevronLeft' size={16} />
          Previous
        </button>
        <button type='button' className='btn btn-secondary btn-sm' disabled={!hasNext} onClick={() => onPage(page + 1)}>
          Next
          <Icon name='chevronRight' size={16} />
        </button>
      </div>
    </nav>
  ) : null;

export const ActivityState = ({ loading, error, empty, emptyText, children }) => {
  if (loading) return <LoadingSpinner label='Loading activity' />;
  if (error) return <p role='alert' className='py-8 text-center text-body-sm text-no'>{error}</p>;
  if (empty) return <p className='py-8 text-center text-body-sm text-fg-muted'>{emptyText}</p>;
  return children;
};

export const FreshnessNote = ({ freshness, what }) => {
  const at = freshness?.generatedAt ? new Date(freshness.generatedAt) : null;
  if (!at || Number.isNaN(at.getTime())) return null;
  return (
    <p className='pt-3 text-caption text-fg-muted'>
      {what} generated at {at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Trade confirmations are authoritative.
    </p>
  );
};
