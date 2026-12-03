import React from 'react';
import { Link } from 'react-router-dom';
import useUserCredit from '../utils/userFinanceTools/FetchUserCredit';
import { CoinAmount } from '../ui/Market';

const Balance = ({ username, className = '' }) => {
  const { userCredit, loading } = useUserCredit(username);
  return (
    <Link
      to='/profile'
      className={`inline-flex items-center gap-1.5 rounded-md text-body-sm font-semibold text-fg ${className}`}
      aria-label={loading || userCredit === null ? 'Your balance' : `Balance: ${userCredit} credits`}
    >
      {loading || userCredit === null ? (
        <span className='h-4 w-12 animate-pulse rounded-sm bg-surface-3' aria-hidden='true' />
      ) : (
        <CoinAmount value={userCredit} />
      )}
    </Link>
  );
};

export default Balance;
