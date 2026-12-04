import React from 'react';
import { Link } from 'react-router-dom';

// Callers may pass more of the market than the steward fields read here.
interface StewardSource {
  creatorUsername?: string | null;
  stewardUsername?: string | null;
  StewardUsername?: string | null;
}

interface StewardTagProps {
  username?: string | null;
  creatorUsername?: string | null;
  className?: string;
}

export const stewardUsernameFor = (market: StewardSource = {}, fallbackUsername: string | null | undefined = '') => (
  market.stewardUsername
  ?? market.StewardUsername
  ?? fallbackUsername
  ?? ''
);

const StewardTag = ({ username, creatorUsername = '', className = '' }: StewardTagProps) => {
  const normalizedUsername = String(username || '').trim();
  const normalizedCreatorUsername = String(creatorUsername || '').trim();
  if (!normalizedUsername || normalizedUsername === 'unknown') {
    return null;
  }
  if (normalizedCreatorUsername && normalizedUsername === normalizedCreatorUsername) {
    return null;
  }

  return (
    <Link
      to={`/user/${normalizedUsername}`}
      className={`inline-flex items-center gap-1 rounded-sm bg-info-subtle px-1.5 py-0.5 text-micro font-medium text-fg-secondary hover:text-fg ${className}`}
      title={`Market steward: ${normalizedUsername}`}
    >
      <span className="font-semibold text-info">Steward</span>
      <span>@{normalizedUsername}</span>
    </Link>
  );
};

export default StewardTag;
