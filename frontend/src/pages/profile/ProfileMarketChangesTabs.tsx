import { useState } from 'react';
import Segmented from '../../components/ui/Segmented';
import { ProfileMarketChangeStatusTab } from './ProfileMarketChangeStatusTab';
import { STATUS_OPTIONS, reviewShortLabelByStatus } from './profileTabs';

export const ProfileMarketChangesTabs = ({ defaultMarketType, defaultStatus }: { defaultMarketType: string; defaultStatus: string }) => {
  const [marketType, setMarketType] = useState(defaultMarketType === 'binary' ? 'binary' : 'grouped');
  const [status, setStatus] = useState(reviewShortLabelByStatus[defaultStatus] ? defaultStatus : 'pending');
  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap gap-3'>
        <Segmented
          legend='Market type'
          options={[
            { value: 'grouped', label: 'Grouped' },
            { value: 'binary', label: 'Binary' },
          ]}
          value={marketType}
          onChange={setMarketType}
        />
        <Segmented legend='Review status' options={STATUS_OPTIONS(reviewShortLabelByStatus)} value={status} onChange={setStatus} />
      </div>
      <ProfileMarketChangeStatusTab key={`${marketType}-${status}`} marketType={marketType} status={status} />
    </div>
  );
};
