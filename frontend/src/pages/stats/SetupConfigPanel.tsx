import { SectionHeader } from './StatsKit';
import type { Stats as StatsResponse } from '../../api/types';

const DEFAULT_SETUP_EXPLANATION = 'Configuration parameter for platform behavior';

export interface SetupConfigPanelProps {
  setupConfiguration: StatsResponse['setupConfiguration'] | undefined;
  setupExplanations?: Partial<Record<string, string>>;
}

export const SetupConfigPanel = ({ setupConfiguration, setupExplanations }: SetupConfigPanelProps) => (
  <div className='space-y-4'>
    <SectionHeader title='Setup configuration'>Platform rules every market and account starts from.</SectionHeader>
    <dl className='divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-1'>
      {setupConfiguration &&
        Object.entries(setupConfiguration).map(([key, value]) => {
          const explanation = setupExplanations?.[key]?.trim() || DEFAULT_SETUP_EXPLANATION;
          return (
            <div key={key} className='grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 px-4 py-3'>
              <dt className='min-w-0'>
                <span className='block font-mono text-body-sm text-fg wrap-anywhere'>{key}</span>
                <span className='block text-caption text-fg-muted'>{explanation}</span>
              </dt>
              <dd className='text-right text-body-sm font-semibold text-fg tabular'>{typeof value === 'number' ? value.toLocaleString() : String(value)}</dd>
            </div>
          );
        })}
    </dl>
  </div>
);
