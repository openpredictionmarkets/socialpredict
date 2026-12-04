import { Coin } from '../../components/ui/Market';
import type { MarketType } from './MarketTypeSection';

export const CreateCostCard = ({ cost, marketType }: { cost: number | null; marketType: MarketType }) => (
  <div className='space-y-4 rounded-3xl border border-border-subtle bg-surface-1 p-5'>
    <div className='space-y-0.5'>
      <p className='flex items-center gap-1.5 text-body-sm font-semibold text-fg'>
        <Coin />
        {cost === null ? 'Loading cost…' : `Costs ${cost} credits`}
      </p>
      <p className='text-caption text-fg-muted'>
        Deducted when you submit and refunded if an admin rejects it.{marketType === 'group' ? ' Initial answers are included.' : ''}
      </p>
    </div>
    <button type='submit' form='create-market-form' className='btn btn-primary btn-lg w-full'>
      {marketType === 'group' ? 'Create market group' : 'Create market'}
    </button>
  </div>
);
