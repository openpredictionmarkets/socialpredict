import PrivateUserInfoLayout from '../../components/layouts/profile/private/PrivateUserInfoLayout';
import PortfolioTabContent from '../../components/layouts/profile/public/PortfolioTabContent';
import UserFinancialStatementsLayout from '../../components/layouts/profile/public/UserFinancialStatementsLayout';
import SiteTabs from '../../components/tabs/SiteTabs';
import type { PrivateProfile } from '../../api/types';

export const ProfileAccountTabs = ({ username, userData, defaultTab }: { username: string; userData: PrivateProfile; defaultTab: string }) => {
  const tabsData = [
    {
      label: 'Details',
      content: <PrivateUserInfoLayout userData={userData} />,
    },
    {
      label: 'Portfolio',
      content: <PortfolioTabContent username={username} />,
    },
    {
      label: 'Financials',
      content: <UserFinancialStatementsLayout username={username} />,
    },
  ];

  return <SiteTabs tabs={tabsData} defaultTab={defaultTab} label='Account sections' />;
};
