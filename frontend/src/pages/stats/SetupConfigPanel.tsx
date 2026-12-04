import { SectionHeader } from './StatsKit';
import type { Stats as StatsResponse } from '../../api/types';

const setupConfigExplanations: Record<string, string> = {
  initialMarketProbability: 'Default probability percentage for new markets when first created',
  initialMarketSubsidization: 'Initial funding provided to new markets to bootstrap liquidity',
  initialMarketYes: 'Starting number of YES shares available in new markets',
  initialMarketNo: 'Starting number of NO shares available in new markets',
  createMarketCost: 'Cost in points for users to create a new prediction market',
  traderBonus: 'Bonus points awarded to users for participating in trading',
  initialAccountBalance: 'Starting balance given to new user accounts',
  maximumDebtAllowed: 'Maximum negative balance users can reach before restrictions',
  minimumBet: 'Smallest bet amount allowed on any market',
  maxDustPerSale: 'Maximum dust (small remainder) allowed when selling positions',
  initialBetFee: 'Fee charged when placing the first bet on a market',
  buySharesFee: 'Fee charged when purchasing shares in a market',
  sellSharesFee: 'Fee charged when selling shares back to the market'
};

export const SetupConfigPanel = ({ setupConfiguration }: { setupConfiguration: StatsResponse['setupConfiguration'] | undefined }) => (
  <div className='space-y-4'>
    <SectionHeader title='Setup configuration'>Platform rules every market and account starts from.</SectionHeader>
    <dl className='divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-1'>
      {setupConfiguration &&
        Object.entries(setupConfiguration).map(([key, value]) => (
          <div key={key} className='grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-4 py-3'>
            <dt className='min-w-0'>
              <span className='block font-mono text-body-sm text-fg wrap-anywhere'>{key}</span>
              <span className='block text-caption text-fg-muted'>{setupConfigExplanations[key] || 'Configuration parameter for platform behavior'}</span>
            </dt>
            <dd className='text-right text-body-sm font-semibold text-fg tabular'>{typeof value === 'number' ? value.toLocaleString() : String(value)}</dd>
          </div>
        ))}
    </dl>
  </div>
);
