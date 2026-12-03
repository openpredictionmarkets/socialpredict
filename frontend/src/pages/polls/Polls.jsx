import React from 'react';
import { EmptyState } from '../../components/markets/MarketList';

const Polls = () => (
  <div className='space-y-6'>
    <h1 className='page-title'>Polls</h1>
    <EmptyState title='Coming soon'>Polls are not available yet.</EmptyState>
  </div>
);

export default Polls;
