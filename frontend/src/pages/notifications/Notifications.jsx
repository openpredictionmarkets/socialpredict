import React from 'react';
import { EmptyState } from '../../components/markets/MarketList';

const Notifications = () => (
  <div className='space-y-6'>
    <h1 className='page-title'>Notifications</h1>
    <EmptyState title='Coming soon'>Notifications are not available yet.</EmptyState>
  </div>
);

export default Notifications;
