import React, { useState } from 'react';
import Tabs from '../ui/Tabs';
import BetsActivityLayout from '../layouts/activity/bets/BetsActivity';
import PositionsActivityLayout from '../layouts/activity/positions/PositionsActivity';
import LeaderboardActivity from '../layouts/activity/leaderboard/LeaderboardActivity';

const ActivityTabs = ({ marketId, market, refreshTrigger }) => {
  const [tab, setTab] = useState('bets');
  return (
    <Tabs
      label='Market activity'
      value={tab}
      onChange={setTab}
      tabs={[
        { id: 'bets', label: 'Trades', content: <BetsActivityLayout marketId={marketId} market={market} refreshTrigger={refreshTrigger} /> },
        { id: 'positions', label: 'Positions', content: <PositionsActivityLayout marketId={marketId} market={market} refreshTrigger={refreshTrigger} /> },
        { id: 'leaderboard', label: 'Leaderboard', content: <LeaderboardActivity marketId={marketId} market={market} refreshTrigger={refreshTrigger} /> },
      ]}
    />
  );
};

export default ActivityTabs;
