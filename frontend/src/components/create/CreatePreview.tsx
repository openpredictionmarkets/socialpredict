import React from 'react';
import { ChanceGauge, TopicTile } from '../markets/MarketKit';
import { GENERAL_TOPIC, topicForTag } from '../markets/topics';
import { formatRelative } from '../../utils/format';
import type { TopicTag } from '../markets/topics';

interface CreatePreviewProps {
  marketType: string;
  title: string;
  yesLabel: string;
  noLabel: string;
  answers: string[];
  tag?: TopicTag | null;
  closes?: string | null;
}

const FAKE_BUTTON = 'flex h-10 min-w-0 items-center justify-center rounded-xl px-3 text-body-sm font-semibold';

// What the market card will look like once it is live. New markets open at the platform's starting probability.
const CreatePreview = ({ marketType, title, yesLabel, noLabel, answers, tag, closes }: CreatePreviewProps) => {
  const topic = tag ? topicForTag(tag) : GENERAL_TOPIC;
  const named = answers.map((a) => a.trim()).filter(Boolean);
  const closeDate = closes ? new Date(closes) : null;
  const closeText = closeDate && !Number.isNaN(closeDate.getTime()) ? `Closes ${formatRelative(closeDate)}` : 'No closing time yet';
  return (
    <div aria-hidden='true' className='rounded-2xl border border-border-subtle bg-surface-1 p-4'>
      <div className='flex items-start gap-3'>
        <TopicTile topic={topic} size={40} />
        <p className={`line-clamp-3 min-w-0 flex-1 text-[0.9375rem] font-semibold leading-snug ${title.trim() ? 'text-fg' : 'text-fg-muted'}`}>
          {title.trim() || 'Your question appears here'}
        </p>
        {marketType === 'binary' && <ChanceGauge p={0.5} />}
      </div>
      {marketType === 'binary' ? (
        <div className='mt-4 grid grid-cols-2 gap-2'>
          <span className={`${FAKE_BUTTON} bg-yes/15 text-yes`}><span className='truncate'>Buy {yesLabel.trim() || 'Yes'}</span></span>
          <span className={`${FAKE_BUTTON} bg-no/15 text-no`}><span className='truncate'>Buy {noLabel.trim() || 'No'}</span></span>
        </div>
      ) : (
        <ul className='mt-4 space-y-2'>
          {(named.length ? named.slice(0, 3) : ['First answer', 'Second answer']).map((label, i) => (
            <li key={`${label}-${i}`} className='flex items-center gap-2 text-body-sm'>
              <span className={`min-w-0 flex-1 truncate ${named.length ? 'text-fg-secondary' : 'text-fg-muted'}`}>{label}</span>
              <span className='rounded-md bg-yes/15 px-2 py-0.5 text-caption font-semibold text-yes'>Yes</span>
              <span className='rounded-md bg-no/15 px-2 py-0.5 text-caption font-semibold text-no'>No</span>
            </li>
          ))}
          {named.length > 3 && <li className='text-caption text-fg-muted'>+{named.length - 3} more</li>}
        </ul>
      )}
      <p className='mt-4 border-t border-border-subtle pt-3 text-caption text-fg-muted'>{topic.label} · {closeText}</p>
    </div>
  );
};

export default CreatePreview;
