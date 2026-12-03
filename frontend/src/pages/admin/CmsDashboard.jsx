import React from 'react';
import SiteTabs from '../../components/tabs/SiteTabs';
import HomeEditor from './HomeEditor';
import MarketDiscoveryLayoutEditor from './MarketDiscoveryLayoutEditor';
import ReportingVisibilityEditor from './ReportingVisibilityEditor';
import SocialShareEditor from './SocialShareEditor';

function CmsDashboard() {
  const tabsData = [
    {
      label: 'Market Discovery Layout',
      content: <MarketDiscoveryLayoutEditor />,
    },
    {
      label: 'Home Page',
      content: <HomeEditor />,
    },
    {
      label: 'Reporting Visibility',
      content: <ReportingVisibilityEditor />,
    },
    {
      label: 'Social Share',
      content: <SocialShareEditor />,
    },
  ];

  return (
    <section className='min-w-0 space-y-5' aria-labelledby='cms-heading'>
      <div>
        <h2 id='cms-heading' className='section-title'>
          Content and discovery
        </h2>
        <p className='mt-1 max-w-prose text-body-sm text-fg-secondary'>Manage public homepage content, market discovery layout planning, and social share defaults.</p>
      </div>
      <SiteTabs tabs={tabsData} defaultTab='Market Discovery Layout' label='CMS sections' />
    </section>
  );
}

export default CmsDashboard;
