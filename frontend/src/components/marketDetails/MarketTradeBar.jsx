import React from 'react';
import Dialog from '../ui/Dialog';
import TradeTabs from '../tabs/TradeTabs';
import { openLogin } from '../modals/login/LoginModal';
import { formatProbability } from '../../utils/format';

// Below xl the trade panel lives in a sheet opened from this bar. On phones it sits above the bottom nav;
// on tablets it spans the content area beside the rail or sidebar.
export const TradeBarShell = ({ children }) => (
  <div
    data-trade-zone
    className='fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-sticky border-t border-border-subtle bg-surface-1 px-4 py-2.5 md:bottom-0 md:left-rail md:pb-[calc(0.625rem+env(safe-area-inset-bottom))] lg:left-sidebar xl:hidden'
  >
    <div className='mx-auto max-w-content'>{children}</div>
  </div>
);

export const LoginToTrade = () => (
  <button type='button' className='btn btn-primary w-full' onClick={() => openLogin()}>
    Log in to trade
  </button>
);

export const MarketTradeBar = ({ isLoggedIn, yesLabel, noLabel, probability, onPick }) => (
  <TradeBarShell>
    {isLoggedIn ? (
      <div className='grid grid-cols-2 gap-2'>
        <button type='button' className='btn btn-yes min-w-0' onClick={() => onPick('YES')}>
          <span className='truncate'>{yesLabel}</span>
          <span className='tabular opacity-80'>{formatProbability(probability)}</span>
        </button>
        <button type='button' className='btn btn-no min-w-0' onClick={() => onPick('NO')}>
          <span className='truncate'>{noLabel}</span>
          <span className='tabular opacity-80'>{formatProbability(1 - probability)}</span>
        </button>
      </div>
    ) : (
      <LoginToTrade />
    )}
  </TradeBarShell>
);

export const TradeSheet = ({ open, outcome, onClose, title, ...tradeProps }) => (
  <Dialog open={open} onClose={onClose} title='Trade' description={title} variant='sheet' size='sm'>
    <TradeTabs key={outcome || 'none'} initialOutcome={outcome} {...tradeProps} />
  </Dialog>
);
