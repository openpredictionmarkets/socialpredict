import React from 'react';
import { Link } from 'react-router-dom';
import { CHIP_CLASS } from '../ui/Market';
import { SERIES_CLASS } from '../charts/GroupedMarketChart';
import { formatProbability } from '../../utils/format';

const resolutionChip = (market) => {
  const result = String(market.resolutionResult || '').toUpperCase();
  if (result === 'YES') return <span className={CHIP_CLASS.yes}>Won</span>;
  if (result === 'NO') return <span className={CHIP_CLASS.no}>Lost</span>;
  return <span className={CHIP_CLASS.neutral}>N/A</span>;
};

// Every answer is its own Yes/No market; rows show its chance and open the trade panel on that answer.
const GroupedAnswers = ({ answers, labelFor, probabilityFor, seriesIndexFor, isTradable, onPick }) => (
  <section aria-labelledby='answers-heading'>
    <h2 id='answers-heading' className='section-title mb-2'>
      Answers <span className='font-normal text-fg-muted tabular'>{answers.length}</span>
    </h2>
    <ul className='divide-y divide-border-subtle border-y border-border-subtle'>
      {answers.map((answer) => {
        const market = answer?.market?.market || {};
        const label = labelFor(answer);
        const p = probabilityFor(answer);
        const series = seriesIndexFor(answer);
        const tradable = isTradable(answer);
        return (
          <li key={answer.marketId} className='flex items-center gap-3 py-3'>
            <div className='min-w-0 flex-1'>
              <Link to={`/markets/${answer.marketId}`} className='block truncate rounded-sm text-body font-medium text-fg underline-offset-2 hover:underline'>
                {label}
              </Link>
              <div className='mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3' aria-hidden='true'>
                <div className={`h-full rounded-full ${series >= 0 ? SERIES_CLASS[series] : 'bg-fg-muted'}`} style={{ width: `${Math.max(1, p * 100)}%` }} />
              </div>
            </div>
            <span className='w-12 shrink-0 text-right text-title-sm font-bold tabular text-fg'>{formatProbability(p, { open: !market.isResolved })}</span>
            <div className='flex w-[6.5rem] shrink-0 justify-end gap-1.5'>
              {market.isResolved ? (
                resolutionChip(market)
              ) : tradable ? (
                <>
                  <button type='button' className='btn btn-sm btn-yes-soft h-9 w-12 px-0' onClick={() => onPick(answer.marketId, 'YES')}>
                    Yes<span className='sr-only'> on {label}</span>
                  </button>
                  <button type='button' className='btn btn-sm btn-no-soft h-9 w-12 px-0' onClick={() => onPick(answer.marketId, 'NO')}>
                    No<span className='sr-only'> on {label}</span>
                  </button>
                </>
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
