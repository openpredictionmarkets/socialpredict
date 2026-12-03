import React, { useState } from 'react';
import Tabs from '../ui/Tabs';
import BuySharesLayout from '../layouts/trade/BuySharesLayout';
import SellSharesLayout from '../layouts/trade/SellSharesLayout';

// Buy/Sell panel shared by the desktop trade aside, the mobile trade sheet and grouped markets.
const TradeTabs = ({ marketId, market, token, onTransactionSuccess, initialOutcome = null, currentProbability, initialTab = 'buy' }) => {
  const [tab, setTab] = useState(initialTab);
  return (
    <div data-trade-zone>
      <Tabs
        label='Trade'
        fill
        size='sm'
        value={tab}
        onChange={setTab}
        panelClassName='pt-5'
        tabs={[
          {
            id: 'buy',
            label: 'Buy',
            content: (
              <BuySharesLayout
                marketId={marketId}
                market={market}
                token={token}
                onTransactionSuccess={onTransactionSuccess}
                initialOutcome={initialOutcome}
                currentProbability={currentProbability}
              />
            ),
          },
          {
            id: 'sell',
            label: 'Sell',
            content: <SellSharesLayout marketId={marketId} market={market} token={token} onTransactionSuccess={onTransactionSuccess} />,
          },
        ]}
      />
    </div>
  );
};

export default TradeTabs;
