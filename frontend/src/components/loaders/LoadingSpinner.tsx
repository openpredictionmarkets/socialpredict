import React from 'react';

interface LoadingSpinnerProps {
  size?: number;
  label?: string;
  block?: boolean;
}

const LoadingSpinner = ({ size = 18, label = 'Loading', block = true }: LoadingSpinnerProps) => {
  const spinner = (
    <span role='status' className='inline-flex items-center gap-2 text-fg-muted'>
      <span
        className='inline-block animate-spin rounded-full border-2 border-border-subtle border-t-fg-secondary'
        style={{ width: size, height: size }}
        aria-hidden='true'
      />
      <span className='sr-only'>{label}</span>
    </span>
  );
  return block ? <div className='flex justify-center py-10'>{spinner}</div> : spinner;
};

export default LoadingSpinner;
