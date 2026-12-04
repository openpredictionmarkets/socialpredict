import React, { useState } from 'react';
import Tabs from '../ui/Tabs';
import BetsActivityLayout from '../layouts/activity/bets/BetsActivity';
import PositionsActivityLayout from '../layouts/activity/positions/PositionsActivity';
import LeaderboardActivity from '../layouts/activity/leaderboard/LeaderboardActivity';
import type { LabelSource } from '../../utils/labelMapping';

const ActivityTabs = ({ marketId, market }: { marketId: string | number; market?: LabelSource }) => {
  const [tab, setTab] = useState('bets');
  return (
    <Tabs
      label='Market activity'
      value={tab}
      onChange={setTab}
      tabs={[
        { id: 'bets', label: 'Trades', content: <BetsActivityLayout marketId={marketId} market={market} /> },
        { id: 'positions', label: 'Positions', content: <PositionsActivityLayout marketId={marketId} market={market} /> },
        { id: 'leaderboard', label: 'Leaderboard', content: <LeaderboardActivity marketId={marketId} market={market} /> },
      ]}
    />
  );
};

export default ActivityTabs;
