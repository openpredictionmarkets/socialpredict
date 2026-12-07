import ProbabilityChart, { SERIES } from '../../charts/ProbabilityChart';
import { pct } from '../../markets/MarketKit';
import { PANEL } from '../DetailKit';
import type { ChartSeries } from '../../charts/ProbabilityChart';

interface GroupedChancePanelProps {
  series: ChartSeries[];
  title: string;
  height: number;
}

export const GroupedChancePanel = ({ series, title, height }: GroupedChancePanelProps) => (
  <section aria-labelledby='group-chance-heading' className={`${PANEL} p-5 sm:p-6`}>
    <h2 id='group-chance-heading' className='sr-only'>Chance over time</h2>
    {series.length > 0 && (
      <ul className='mb-4 flex flex-wrap gap-x-5 gap-y-1.5' aria-hidden='true'>
        {series.map((x, i) => (
          <li key={x.label} className='flex items-center gap-2 text-body-sm text-fg-secondary'>
            <span className='h-2.5 w-2.5 rounded-full' style={{ background: SERIES[i] }} />
            {x.label} <span className='font-semibold tabular-nums text-fg'>{pct(x.history[x.history.length - 1].p)}</span>
          </li>
        ))}
      </ul>
    )}
    {series.length > 0 ? (
      <ProbabilityChart series={series} height={height} label={`Chance over time for the leading answers of ${title}`} />
    ) : (
      <p className='rounded-xl bg-surface-2 px-4 py-10 text-center text-body-sm text-fg-muted'>The chart appears after the first trade.</p>
    )}
  </section>
);
