import React from 'react';

const LoadingSpinner = ({ size = 18, label = 'Loading', block = false }) => {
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
