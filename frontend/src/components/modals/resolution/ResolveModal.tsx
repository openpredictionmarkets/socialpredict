import React, { useState } from 'react';
import Dialog from '../../ui/Dialog';
import Icon from '../../ui/Icon';
import { OutcomePicker, InlineAlert } from '../../trade/TradeFields';
import { toast } from '../../ui/Toast';
import { resolveMarket } from './ResolveUtils';
import { useMarketLabels } from '../../../hooks/useMarketLabels';
import type { LabelSource } from '../../../utils/labelMapping';

interface ResolveModalButtonProps {
  marketId: string | number;
  token?: string | null;
  market: LabelSource;
  onResolved?: () => void;
  className?: string;
}

const ResolveModalButton = ({ marketId, token, market, onResolved, className = 'btn btn-secondary' }: ResolveModalButtonProps) => {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<'YES' | 'NO' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { yesLabel, noLabel } = useMarketLabels(market);

  const close = () => {
    if (submitting) return;
    setOpen(false);
    setSelected(null);
    setError('');
  };

  const confirm = () => {
    if (!selected) {
      setError('Choose the outcome this market resolved to.');
      return;
    }
    setSubmitting(true);
    setError('');
    resolveMarket(marketId, token, selected)
      .then(() => {
        setSubmitting(false);
        setOpen(false);
        toast(`Market resolved as ${selected === 'YES' ? yesLabel : noLabel}.`);
        onResolved?.();
      })
      .catch((err: Error) => {
        setSubmitting(false);
        setError(err?.message || 'The market could not be resolved.');
      });
  };

  return (
    <>
      <button type='button' onClick={() => setOpen(true)} className={className} disabled={!token}>
        <Icon name='check' size={18} />
        Resolve market
      </button>
      <Dialog
        open={open}
        onClose={close}
        title='Resolve market'
        description='Resolution is final and pays out every position. It cannot be undone.'
        size='sm'
        footer={
          <>
            <button type='button' className='btn btn-ghost' onClick={close} disabled={submitting}>
              Cancel
            </button>
            <button type='button' className='btn btn-primary' onClick={confirm} disabled={submitting || !selected}>
              {submitting ? 'Resolving…' : selected ? `Resolve as ${selected === 'YES' ? yesLabel : noLabel}` : 'Resolve'}
            </button>
          </>
        }
      >
        <div className='space-y-4'>
          <OutcomePicker legend='Outcome' value={selected} onChange={(v) => { setSelected(v); setError(''); }} yesLabel={yesLabel} noLabel={noLabel} />
          {error && <InlineAlert>{error}</InlineAlert>}
        </div>
      </Dialog>
    </>
  );
};

export default ResolveModalButton;
