import React from 'react';
import { Link } from 'react-router-dom';
import { CHIP_CLASS } from '../ui/Market';
import { SERIES } from '../charts/ProbabilityChart';
import { formatNumber, formatProbability } from '../../utils/format';

interface AnswerMarket {
  isResolved?: boolean;
  resolutionResult?: string | null;
}

// The fields read here; callers pass their own answer shape through to the callbacks.
export interface GroupedAnswerRow {
  marketId: number;
  market?: { totalVolume?: number; market?: AnswerMarket | null } | null;
  summary?: { totalVolume?: number } | null;
}

interface GroupedAnswersProps<Answer extends GroupedAnswerRow> {
  answers: Answer[];
  labelFor: (answer: Answer) => string;
  probabilityFor: (answer: Answer) => number;
  seriesIndexFor: (answer: Answer) => number;
  isTradable: (answer: Answer) => boolean;
  onPick: (marketId: number, outcome: 'YES' | 'NO') => void;
  selectedId?: string | number | null;
}

const resolutionChip = (market: AnswerMarket) => {
  const result = String(market.resolutionResult || '').toUpperCase();
  if (result === 'YES') return <span className={CHIP_CLASS.yes}>Won</span>;
  if (result === 'NO') return <span className={CHIP_CLASS.no}>Lost</span>;
  return <span className={CHIP_CLASS.neutral}>N/A</span>;
};

const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 sm:grid-cols-[minmax(0,1fr)_5.5rem_15rem]';
const BUY = 'inline-flex h-11 min-w-0 items-center justify-center gap-1 rounded-xl text-body-sm font-semibold transition-colors duration-fast';

// Every answer is its own Yes/No market; rows show its chance and open the trade ticket on that answer.
const GroupedAnswers = <Answer extends GroupedAnswerRow>({ answers, labelFor, probabilityFor, seriesIndexFor, isTradable, onPick, selectedId }: GroupedAnswersProps<Answer>) => (
  <section aria-labelledby='answers-heading' className='overflow-hidden rounded-3xl border border-border-subtle bg-surface-1'>
    <div className={`${ROW} border-b border-border-subtle py-3 text-caption font-medium text-fg-muted`}>
      <h2 id='answers-heading'>
        Outcome <span className='tabular'>· {answers.length}</span>
      </h2>
      <span className='text-right sm:text-center'>Chance</span>
      <span className='hidden sm:block' />
    </div>
    <ul className='divide-y divide-border-subtle'>
      {[...answers].sort((x, y) => probabilityFor(y) - probabilityFor(x)).map((answer) => {
        const market: AnswerMarket = answer?.market?.market || {};
        const label = labelFor(answer);
        const p = probabilityFor(answer);
        const series = seriesIndexFor(answer);
        const tradable = isTradable(answer);
        const selected = Number(selectedId) === Number(answer.marketId);
        const volume = Number(answer?.summary?.totalVolume ?? answer?.market?.totalVolume) || 0;
        return (
          <li key={answer.marketId} className={`${ROW} py-4 ${selected && tradable ? 'shadow-[inset_3px_0_0_rgb(var(--fg))]' : ''}`}>
            <div className='flex min-w-0 items-center gap-3'>
              <span className='h-2.5 w-2.5 shrink-0 rounded-full' style={{ background: series >= 0 ? SERIES[series] : 'rgb(var(--border-strong))' }} aria-hidden='true' />
              <span className='min-w-0'>
                <Link to={`/markets/${answer.marketId}`} className='block truncate rounded-sm text-body font-semibold text-fg underline-offset-2 hover:underline'>
                  {label}
                </Link>
                <span className='text-caption tabular text-fg-muted'>{formatNumber(Math.round(volume), { compact: true })} vol</span>
              </span>
            </div>
            <span className='text-right text-[1.5rem] font-bold tabular-nums text-fg sm:text-center'>{formatProbability(p, { open: !market.isResolved })}</span>
            <div className='col-span-2 flex justify-end gap-2 sm:col-span-1'>
              {market.isResolved ? (
                resolutionChip(market)
              ) : tradable ? (
                <div className='grid w-full grid-cols-2 gap-2'>
                  <button type='button' className={`${BUY} bg-yes/15 text-yes hover:bg-yes hover:text-on-yes`} onClick={() => onPick(answer.marketId, 'YES')}>
                    Yes <span className='tabular-nums'>{formatProbability(p)}</span>
                    <span className='sr-only'> on {label}</span>
                  </button>
                  <button type='button' className={`${BUY} bg-no/15 text-no hover:bg-no hover:text-on-no`} onClick={() => onPick(answer.marketId, 'NO')}>
                    No <span className='tabular-nums'>{formatProbability(1 - p)}</span>
                    <span className='sr-only'> on {label}</span>
                  </button>
                </div>
              ) : (
                <span className='text-caption text-fg-muted'>Closed</span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);

export default GroupedAnswers;
