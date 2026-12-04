import React from 'react';
import { Link } from 'react-router-dom';

// The existing "SP" monogram, set in mono on the brand accent; wordmark beside it when there is room.
interface BrandMarkProps {
  showWordmark?: boolean;
  className?: string;
}

const BrandMark = ({ showWordmark = true, className = '' }: BrandMarkProps) => (
  <Link to='/' className={`inline-flex shrink-0 items-center gap-2.5 rounded-md ${className}`} aria-label='SocialPredict home'>
    <span
      className='inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-[0.8125rem] font-bold tracking-tight text-on-accent'
      aria-hidden='true'
    >
      SP
    </span>
    {showWordmark && <span className='hidden text-[1.1875rem] font-bold tracking-[-0.02em] text-fg min-[380px]:inline'>SocialPredict</span>}
  </Link>
);

export default BrandMark;
