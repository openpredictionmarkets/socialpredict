import React from 'react';
import Icon from '../ui/Icon';
import { getResolvedText } from '../../utils/labelMapping';
import type { LabelSource } from '../../utils/labelMapping';

interface ResolutionAlertProps {
  isResolved?: boolean;
  resolutionResult?: string | null;
  market?: LabelSource;
}

const TONES = {
  YES: 'border-yes/40 bg-yes-subtle',
  NO: 'border-no/40 bg-no-subtle',
  NA: 'border-border-subtle bg-surface-2',
};

const ResolutionAlert = ({ isResolved, resolutionResult, market }: ResolutionAlertProps) => {
  if (!isResolved) return null;
  const result = String(resolutionResult || '').toUpperCase();
  const tone = result === 'YES' ? 'YES' : result === 'NO' ? 'NO' : 'NA';
  const label = market ? getResolvedText(resolutionResult, market).replace('Resolved ', '') : resolutionResult;
  return (
    <div role='status' className={`flex items-start gap-3 rounded-md border px-4 py-3 ${TONES[tone]}`}>
      <Icon name='check' size={20} className={`mt-0.5 shrink-0 ${tone === 'YES' ? 'text-yes' : tone === 'NO' ? 'text-no' : 'text-fg-muted'}`} />
      <div>
        <p className='text-body-sm font-semibold text-fg'>Resolved {label}</p>
        <p className='text-body-sm text-fg-secondary'>Trading has ended and positions have been paid out.</p>
      </div>
    </div>
  );
};

export default ResolutionAlert;
