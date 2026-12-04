import React, { useId } from 'react';
import { formatProbability } from '../../utils/format';
import { Coin } from '../ui/Market';
import type { HTMLAttributes, ReactNode } from 'react';

type Side = 'YES' | 'NO';

interface OutcomePickerProps {
  legend?: ReactNode;
  hideLegend?: boolean;
  value: string | null;
  onChange: (outcome: Side) => void;
  yesLabel: ReactNode;
  noLabel: ReactNode;
  probability?: number | null;
  disabledOutcomes?: string[];
  extra?: Partial<Record<Side, ReactNode>>;
}

// A real change event, or the minimal one the quick-add buttons build.
export interface AmountChange {
  target: { value: string };
}

interface AmountFieldProps {
  label?: ReactNode;
  value: string | number;
  onChange: (event: AmountChange) => void;
  max?: number;
  disabled?: boolean;
  hint?: ReactNode;
  quickAdds?: number[];
  id?: string;
}

interface InlineAlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'error' | 'warning' | 'success' | 'info';
  children?: ReactNode;
}

const TONE = {
  YES: { on: 'border-yes bg-yes text-on-yes', off: 'border-transparent bg-yes/10 text-yes hover:bg-yes/20' },
  NO: { on: 'border-no bg-no text-on-no', off: 'border-transparent bg-no/10 text-no hover:bg-no/20' },
};

// Yes/No choice as native radios: arrow keys, labels and screen readers work without extra code.
export const OutcomePicker = ({ legend = 'Outcome', hideLegend = false, value, onChange, yesLabel, noLabel, probability, disabledOutcomes = [], extra = {} }: OutcomePickerProps) => {
  const name = useId();
  const options: Array<{ value: Side; label: ReactNode; p: number | null | undefined }> = [
    { value: 'YES', label: yesLabel, p: probability },
    { value: 'NO', label: noLabel, p: probability == null ? null : 1 - probability },
  ];
  return (
    <fieldset>
      <legend className={hideLegend ? 'sr-only' : 'field-label'}>{legend}</legend>
      <div className='grid grid-cols-2 gap-2.5'>
        {options.map((o) => {
          const checked = value === o.value;
          const disabled = disabledOutcomes.includes(o.value);
          return (
            <label
              key={o.value}
              className={`relative flex min-h-[3.5rem] min-w-0 cursor-pointer flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg
                ${checked ? TONE[o.value].on : TONE[o.value].off} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <input type='radio' name={name} value={o.value} checked={checked} disabled={disabled} onChange={() => onChange(o.value)} className='sr-only' />
              <span className='max-w-full truncate text-[0.9375rem] font-semibold'>{o.label}</span>
              {o.p != null && <span className='text-caption font-semibold tabular-nums'>{formatProbability(o.p)}</span>}
              {extra[o.value] && <span className='text-caption'>{extra[o.value]}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export const AmountField = ({ label = 'Amount', value, onChange, max, disabled, hint, quickAdds = [1, 10, 25, 100], id }: AmountFieldProps) => {
  const autoId = useId();
  const inputId = id || autoId;
  const hintId = `${inputId}-hint`;
  const current = Number(value) || 0;
  const chip = 'flex-1 rounded-lg border border-border-subtle py-1.5 text-caption font-semibold tabular-nums text-fg-secondary transition-colors hover:border-border-strong hover:text-fg disabled:opacity-50';
  return (
    <div>
      <label htmlFor={inputId} className='field-label flex items-center justify-between'>
        {label} <span className='font-normal text-fg-muted'>credits</span>
      </label>
      <div className='flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-2 px-4 transition-colors focus-within:border-fg focus-within:shadow-[0_0_0_1px_rgb(var(--fg))]'>
        <Coin />
        <input
          id={inputId}
          type='number'
          inputMode='numeric'
          min={1}
          max={max}
          step={1}
          value={value}
          onChange={onChange}
          disabled={disabled}
          aria-describedby={hint ? hintId : undefined}
          className='h-14 w-full min-w-0 appearance-none bg-transparent text-right text-[1.75rem] font-bold tabular-nums text-fg input-bare [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
        />
      </div>
      {quickAdds.length > 0 && (
        <div className='mt-2.5 flex gap-1.5'>
          {quickAdds.map((n) => (
            <button
              key={n}
              type='button'
              disabled={disabled}
              onClick={() => onChange({ target: { value: String(max ? Math.min(current + n, max) : current + n) } })}
              className={chip}
            >
              +{n}
            </button>
          ))}
          {// An unset max compares as false.
          max! > 0 && (
            <button type='button' disabled={disabled} onClick={() => onChange({ target: { value: String(max) } })} className={chip}>
              Max
            </button>
          )}
        </div>
      )}
      {hint && (
        <p id={hintId} className='field-hint'>
          {hint}
        </p>
      )}
    </div>
  );
};

export const SummaryRow = ({ label, children, strong = false }: { label: ReactNode; children?: ReactNode; strong?: boolean }) => (
  <div className='flex items-baseline justify-between gap-3'>
    <dt className='text-fg-muted'>{label}</dt>
    <dd className={`tabular text-right ${strong ? 'font-semibold text-fg' : 'text-fg-secondary'}`}>{children}</dd>
  </div>
);

export const InlineAlert = ({ tone = 'error', children, ...rest }: InlineAlertProps) => {
  const tones: Record<string, string> = {
    error: 'border-no/40 bg-no-subtle text-fg',
    warning: 'border-warning/40 bg-warning-subtle text-fg',
    success: 'border-yes/40 bg-yes-subtle text-fg',
    info: 'border-info/40 bg-info-subtle text-fg',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-md border px-3 py-2.5 text-body-sm ${tones[tone]}`} {...rest}>
      {children}
    </div>
  );
};
