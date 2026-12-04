import React, { useState } from 'react';
import Tabs from '../../components/ui/Tabs';
import Segmented from '../../components/ui/Segmented';
import Dialog from '../../components/ui/Dialog';
import Icon from '../../components/ui/Icon';
import { toast } from '../../components/ui/Toast';
import { Avatar, CHIP_CLASS, CoinAmount, Delta, Probability, SplitBar } from '../../components/ui/Market';
import { AmountField, InlineAlert, OutcomePicker } from '../../components/trade/TradeFields';
import { MarketListSkeleton, EmptyState } from '../../components/markets/MarketList';
import MarketChart from '../../components/charts/MarketChart';
import MarketTagChips, { MARKET_TAG_COLOR_OPTIONS } from '../../components/markets/MarketTagChips';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import type { ReactNode } from 'react';

// Living reference for the design system: every block uses the real components.
const SURFACES = ['canvas', 'surface-1', 'surface-2', 'surface-3'];
const SEMANTIC = [
  ['accent', 'bg-accent'],
  ['yes', 'bg-yes'],
  ['no', 'bg-no'],
  ['warning', 'bg-warning'],
  ['info', 'bg-info'],
  ['series-1', 'bg-series-1'],
  ['series-2', 'bg-series-2'],
  ['series-3', 'bg-series-3'],
  ['series-4', 'bg-series-4'],
];
const SURFACE_CLASS: Record<string, string> = { canvas: 'bg-canvas', 'surface-1': 'bg-surface-1', 'surface-2': 'bg-surface-2', 'surface-3': 'bg-surface-3' };
const TYPE_SCALE = [
  ['num-hero', 'text-num-hero font-bold tabular', '62%'],
  ['h1', 'text-h1 font-bold', 'Will it rain in Zagreb on Friday?'],
  ['h2', 'text-h2 font-semibold', 'Section heading'],
  ['title-sm', 'text-title-sm font-semibold', 'Card title'],
  ['body', 'text-body', 'Body copy for descriptions and resolution criteria.'],
  ['body-sm', 'text-body-sm', 'Secondary copy, table cells and controls.'],
  ['caption', 'text-caption text-fg-muted', 'Captions, metadata and hints'],
];

const now = Date.now();
const DAY = 86400000;
const SAMPLE_CHANGES = [0.5, 0.56, 0.48, 0.61, 0.66, 0.59, 0.71].map((probability, i) => ({ probability, timestamp: new Date(now - (6 - i) * 3 * DAY).toISOString() }));

const Block = ({ title, children }: { title: string; children?: ReactNode }) => (
  <section className='space-y-4'>
    <h2 className='section-title border-b border-border-subtle pb-2'>{title}</h2>
    {children}
  </section>
);

const Style = () => {
  const [tab, setTab] = useState('one');
  const [segment, setSegment] = useState('open');
  const [outcome, setOutcome] = useState('YES');
  const [amount, setAmount] = useState<number | ''>(25);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className='space-y-12'>
      <header className='space-y-2'>
        <h1 className='page-title'>Design system</h1>
        <p className='max-w-prose text-body text-fg-secondary'>Tokens and components used across SocialPredict. Toggle the theme to check both palettes.</p>
      </header>

      <Block title='Colour'>
        <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
          {SURFACES.map((name) => (
            <div key={name} className='overflow-hidden rounded-md border border-border-subtle'>
              <div className={`h-14 ${SURFACE_CLASS[name]}`} />
              <p className='px-3 py-2 font-mono text-caption text-fg-secondary'>{name}</p>
            </div>
          ))}
        </div>
        <div className='grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9'>
          {SEMANTIC.map(([name, cls]) => (
            <div key={name} className='space-y-1.5'>
              <div className={`h-10 rounded-md ${cls}`} />
              <p className='font-mono text-caption text-fg-secondary'>{name}</p>
            </div>
          ))}
        </div>
      </Block>

      <Block title='Type'>
        <dl className='space-y-3'>
          {TYPE_SCALE.map(([name, cls, sample]) => (
            <div key={name} className='grid gap-1 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-baseline'>
              <dt className='font-mono text-caption text-fg-muted'>{name}</dt>
              <dd className={`${cls} text-fg wrap-anywhere`}>{sample}</dd>
            </div>
          ))}
        </dl>
      </Block>

      <Block title='Buttons'>
        <div className='flex flex-wrap gap-2'>
          <button type='button' className='btn btn-primary'>Primary</button>
          <button type='button' className='btn btn-secondary'>Secondary</button>
          <button type='button' className='btn btn-ghost'>Ghost</button>
          <button type='button' className='btn btn-yes'>Buy Yes</button>
          <button type='button' className='btn btn-no'>Buy No</button>
          <button type='button' className='btn btn-yes-soft'>Yes</button>
          <button type='button' className='btn btn-no-soft'>No</button>
          <button type='button' className='btn btn-danger'>Delete</button>
          <button type='button' className='btn btn-primary' disabled>Disabled</button>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <button type='button' className='btn btn-sm btn-secondary'>Small</button>
          <button type='button' className='btn btn-secondary'>Default</button>
          <button type='button' className='btn btn-lg btn-secondary'>Large</button>
          <button type='button' className='btn btn-secondary' onClick={() => toast('Saved. This is a toast.')}>
            <Icon name='bell' size={18} />
            Show toast
          </button>
          <button type='button' className='btn btn-secondary' onClick={() => setDialogOpen(true)}>Open dialog</button>
        </div>
      </Block>

      <Block title='Chips and tags'>
        <div className='flex flex-wrap gap-2'>
          {Object.entries(CHIP_CLASS).map(([tone, cls]) => (
            <span key={tone} className={cls}>{tone}</span>
          ))}
        </div>
        <MarketTagChips tags={MARKET_TAG_COLOR_OPTIONS.map((o) => ({ slug: o.key, displayName: o.label, colorKey: o.key }))} />
      </Block>

      <Block title='Market data'>
        <div className='flex flex-wrap items-center gap-6'>
          <Probability value={0.62} />
          <Delta points={4} />
          <Delta points={-7} />
          <Delta points={0} />
          <CoinAmount value={12840} />
          <CoinAmount value={12840} compact />
          <span className='inline-flex items-center gap-2'>
            <Avatar emoji='🦊' name='fox' size={28} />
            <Avatar name='admin' size={28} />
          </span>
          <SplitBar probability={0.62} className='w-32' />
        </div>
        <div className='panel panel-pad'>
          <MarketChart data={SAMPLE_CHANGES} currentProbability={0.71} closeDateTime={new Date(now + 30 * DAY).toISOString()} />
        </div>
      </Block>

      <Block title='Forms'>
        <div className='grid gap-6 md:grid-cols-2'>
          <div className='space-y-4'>
            <div>
              <label htmlFor='style-text' className='field-label'>Question title</label>
              <input id='style-text' className='input' placeholder='Will…' aria-describedby='style-text-hint' />
              <p id='style-text-hint' className='field-hint'>Phrase it so it resolves Yes or No.</p>
            </div>
            <div>
              <label htmlFor='style-select' className='field-label'>Category</label>
              <select id='style-select' className='input'>
                <option>Sports</option>
                <option>Politics</option>
              </select>
            </div>
            <div>
              <label htmlFor='style-error' className='field-label'>Close date</label>
              <input id='style-error' className='input border-no' aria-invalid='true' aria-describedby='style-error-msg' defaultValue='Yesterday' />
              <p id='style-error-msg' className='field-error'>Choose a date in the future.</p>
            </div>
            <Segmented
              legend='Status'
              options={[
                { value: 'open', label: 'Open' },
                { value: 'closed', label: 'Closed' },
                { value: 'all', label: 'All' },
              ]}
              value={segment}
              onChange={setSegment}
            />
          </div>
          <div className='panel panel-pad space-y-4' data-trade-zone>
            <OutcomePicker value={outcome} onChange={setOutcome} yesLabel='Yes' noLabel='No' probability={0.62} legend='Buy' />
            <AmountField value={amount} onChange={(e) => setAmount(Number(e.target.value) || '')} />
          </div>
        </div>
        <div className='space-y-2'>
          <InlineAlert tone='info'>Info: markets close at the time shown in your timezone.</InlineAlert>
          <InlineAlert tone='success'>Success: your trade went through.</InlineAlert>
          <InlineAlert tone='warning'>Warning: this market closes in 2 hours.</InlineAlert>
          <InlineAlert>Error: the trade could not be placed.</InlineAlert>
        </div>
      </Block>

      <Block title='Navigation'>
        <Tabs
          label='Example tabs'
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'one', label: 'Trades', content: <p className='text-body-sm text-fg-secondary'>Tabs use arrow keys, Home and End.</p> },
            { id: 'two', label: 'Positions', badge: 3, content: <p className='text-body-sm text-fg-secondary'>Second panel.</p> },
            { id: 'three', label: 'Leaderboard', content: <p className='text-body-sm text-fg-secondary'>Third panel.</p> },
          ]}
        />
      </Block>

      <Block title='Loading and empty states'>
        <div className='grid gap-6 md:grid-cols-2'>
          <MarketListSkeleton rows={3} />
          <div className='space-y-4'>
            <LoadingSpinner label='Loading example' />
            <EmptyState title='No markets match'>Try a different search or status.</EmptyState>
          </div>
        </div>
      </Block>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title='Example dialog'
        description='Focus is trapped here and the page behind is inert.'
        size='sm'
        footer={
          <>
            <button type='button' className='btn btn-ghost' onClick={() => setDialogOpen(false)}>Cancel</button>
            <button type='button' className='btn btn-primary' onClick={() => setDialogOpen(false)}>Confirm</button>
          </>
        }
      >
        <p className='text-body-sm text-fg-secondary'>Dialogs become bottom sheets on small screens when used with the sheet variant.</p>
      </Dialog>
    </div>
  );
};

export default Style;
