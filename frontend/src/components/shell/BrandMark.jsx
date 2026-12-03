import React from 'react';
import { Link } from 'react-router-dom';

// The existing "SP" monogram, set in mono on the brand accent; wordmark beside it when there is room.
const BrandMark = ({ showWordmark = true, className = '' }) => (
  <Link to='/' className={`inline-flex items-center gap-2.5 rounded-md ${className}`} aria-label='SocialPredict home'>
    <span
      className='inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent font-mono text-[0.8125rem] font-medium tracking-tight text-on-accent'
      aria-hidden='true'
    >
      SP
    </span>
    {showWordmark && <span className='text-title-sm font-bold tracking-[-0.01em] text-fg'>SocialPredict</span>}
  </Link>
);

export default BrandMark;
