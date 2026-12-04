import React, { useId } from 'react';
import Dialog from '../ui/Dialog';
import Segmented from '../ui/Segmented';
import { InlineAlert } from '../trade/TradeFields';
import type { ReactNode } from 'react';

export type GroupResolveMode = 'exclusive_yes' | 'manual' | 'na';
export type AnswerResolution = 'YES' | 'NO';

interface RadioOption<Value> {
  value: Value;
  title: ReactNode;
  detail?: ReactNode;
}

interface RadioRowsProps<Value> {
  legend: ReactNode;
  name: string;
  options: RadioOption<Value>[];
  value: Value | null;
  onChange: (value: Value) => void;
}

interface GroupedResolveDialogProps<Answer extends { marketId: number }> {
  open: boolean;
  onClose: () => void;
  answers: Answer[];
  mode: GroupResolveMode;
  onModeChange: (mode: GroupResolveMode) => void;
  winningMarketId: number | null;
  onWinnerChange: (marketId: number) => void;
  manualResolutions: Record<number, AnswerResolution>;
  onManualChange: (marketId: number, resolution: AnswerResolution) => void;
  error?: string;
  submitting: boolean;
  onSubmit: () => void;
  labelFor: (answer: Answer) => string;
}

const MODES: RadioOption<GroupResolveMode>[] = [
  { value: 'exclusive_yes', title: 'One answer wins', detail: 'The chosen answer resolves Yes and every other answer resolves No.' },
  { value: 'manual', title: 'Resolve each answer', detail: 'Set Yes or No for every answer independently.' },
  { value: 'na', title: 'Cancel as N/A', detail: 'Every answer resolves N/A and traders are refunded.' },
];

// Native radios styled as selectable rows.
const RadioRows = <Value extends string | number>({ legend, name, options, value, onChange }: RadioRowsProps<Value>) => (
  <fieldset>
    <legend className='field-label'>{legend}</legend>
    <div className='space-y-2'>
      {options.map((o) => {
        const checked = String(value) === String(o.value);
        return (
          <label
            key={o.value}
            className={`flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg ${
              checked ? 'border-fg bg-surface-2' : 'border-border-subtle hover:border-border-strong'
            }`}
          >
            <input type='radio' name={name} value={o.value} checked={checked} onChange={() => onChange(o.value)} className='sr-only' />
            <span aria-hidden='true' className={`mt-1 h-3 w-3 shrink-0 rounded-full border-2 ${checked ? 'border-fg bg-fg' : 'border-border-strong'}`} />
            <span className='min-w-0'>
              <span className='block text-body-sm font-semibold text-fg wrap-anywhere'>{o.title}</span>
              {o.detail && <span className='block text-caption text-fg-muted'>{o.detail}</span>}
            </span>
          </label>
        );
      })}
    </div>
  </fieldset>
);

const GroupedResolveDialog = <Answer extends { marketId: number }>({
  open,
  onClose,
  answers,
  mode,
  onModeChange,
  winningMarketId,
  onWinnerChange,
  manualResolutions,
  onManualChange,
  error,
  submitting,
  onSubmit,
  labelFor,
}: GroupedResolveDialogProps<Answer>) => {
  const name = useId();
  const winner = answers.find((a) => Number(a.marketId) === Number(winningMarketId));
  const confirmLabel = mode === 'na' ? 'Resolve all as N/A' : mode === 'exclusive_yes' ? (winner ? `Resolve: ${labelFor(winner)} wins` : 'Choose a winner') : 'Resolve answers';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title='Resolve market'
      description='Resolution applies to every answer and pays out all positions. It cannot be undone.'
      size='md'
      footer={
        <>
          <button type='button' className='btn btn-ghost' onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type='button' className='btn btn-primary min-w-0' onClick={onSubmit} disabled={submitting || (mode === 'exclusive_yes' && !winningMarketId)}>
            <span className='truncate'>{submitting ? 'Resolving…' : confirmLabel}</span>
          </button>
        </>
      }
    >
      <div className='space-y-5'>
        {error && <InlineAlert>{error}</InlineAlert>}
        <RadioRows legend='How should this resolve?' name={`${name}-mode`} options={MODES} value={mode} onChange={onModeChange} />
        {mode === 'exclusive_yes' && (
          <RadioRows
            legend='Winning answer'
            name={`${name}-winner`}
            value={winningMarketId}
            onChange={(v) => onWinnerChange(Number(v))}
            options={answers.map((a) => ({ value: a.marketId, title: labelFor(a) }))}
          />
        )}
        {mode === 'manual' && (
          <ul className='divide-y divide-border-subtle rounded-2xl border border-border-subtle'>
            {answers.map((a) => (
              <li key={a.marketId} className='flex items-center justify-between gap-3 px-3 py-2'>
                <span className='min-w-0 truncate text-body-sm font-medium text-fg'>{labelFor(a)}</span>
                <Segmented
                  legend={`Resolution for ${labelFor(a)}`}
                  size='sm'
                  options={[
                    { value: 'YES', label: 'Yes' },
                    { value: 'NO', label: 'No' },
                  ]}
                  value={manualResolutions[a.marketId] || 'NO'}
                  onChange={(v) => onManualChange(a.marketId, v)}
                  className='shrink-0'
                />
              </li>
            ))}
          </ul>
        )}
        {mode === 'na' && <InlineAlert tone='warning'>Every answer resolves N/A. Traders are refunded and no profit is paid.</InlineAlert>}
      </div>
    </Dialog>
  );
};

export default GroupedResolveDialog;
