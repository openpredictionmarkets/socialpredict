import React from 'react';

// Legacy names kept for existing callers; both render the design-system primary button.
const SiteButton = ({ onClick, children, type, disabled = false, className = '' }) => (
  <button type={type} onClick={onClick} disabled={disabled} className={`btn btn-primary ${className}`}>
    {children || 'Select'}
  </button>
);

export const SiteButtonSmall = ({ onClick, children = 'Action', type = 'button', disabled = false, className = '' }) => (
  <button type={type} onClick={onClick} disabled={disabled} className={`btn btn-sm btn-primary ${className}`}>
    {children}
  </button>
);

export default SiteButton;
