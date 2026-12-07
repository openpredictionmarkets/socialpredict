import { useState } from 'react';
import Segmented from '../../components/ui/Segmented';
import { ProfileMarketLifecycleTab } from './ProfileMarketLifecycleTab';
import { STATUS_OPTIONS, lifecycleShortLabelByStatus } from './profileTabs';

export const ProfileMarketsTabs = ({ defaultStatus }: { defaultStatus: string }) => {
  const [status, setStatus] = useState(lifecycleShortLabelByStatus[defaultStatus] ? defaultStatus : 'proposed');
  return (
    <div className='space-y-4'>
      <Segmented legend='Market status' options={STATUS_OPTIONS(lifecycleShortLabelByStatus)} value={status} onChange={setStatus} />
      <ProfileMarketLifecycleTab key={status} status={status} />
    </div>
  );
};
