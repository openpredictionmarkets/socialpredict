import React from 'react';
import ModeratorMarketReview from '../../components/layouts/admin/ModeratorMarketReview';
import UserQueue from '../../components/layouts/admin/UserQueue';
import CmsDashboard from './CmsDashboard';
import SiteTabs from '../../components/tabs/SiteTabs';

function AdminDashboard({ defaultTab = 'Review Markets', defaultReviewTab = 'Pending Review', defaultUserTab = 'Non-Moderators' }) {
  const tabsData = [
    { label: 'Review Markets', content: <ModeratorMarketReview defaultTab={defaultReviewTab} /> },
    { label: 'User Governance', content: <UserQueue defaultTab={defaultUserTab} /> },
    { label: 'CMS', content: <CmsDashboard /> },
  ];

  return (
    <div className='min-w-0 space-y-6'>
      <h1 className='page-title'>Admin</h1>
      <SiteTabs tabs={tabsData} defaultTab={defaultTab} label='Admin sections' />
    </div>
  );
}

export default AdminDashboard;
