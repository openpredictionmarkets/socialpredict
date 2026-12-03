import React, { useId } from 'react';
import { formatProbability } from '../../utils/format';
import { Coin } from '../ui/Market';

const TONE = {
  YES: { ring: 'border-yes bg-yes-subtle', dot: 'border-yes bg-yes', text: 'text-yes' },
  NO: { ring: 'border-no bg-no-subtle', dot: 'border-no bg-no', text: 'text-no' },
};

// Yes/No choice as native radios: arrow keys, labels and screen readers work without extra code.
export const OutcomePicker = ({ legend = 'Outcome', value, onChange, yesLabel, noLabel, probability, disabledOutcomes = [], extra = {} }) => {
  const name = useId();
  const options = [
    { value: 'YES', label: yesLabel, p: probability },
    { value: 'NO', label: noLabel, p: probability == null ? null : 1 - probability },
  ];
  return (
    <fieldset>
      <legend className='field-label'>{legend}</legend>
      <div className='grid grid-cols-2 gap-2'>
        {options.map((o) => {
          const checked = value === o.value;
          const disabled = disabledOutcomes.includes(o.value);
          return (
            <label
              key={o.value}
              className={`relative flex min-h-[3.5rem] min-w-0 cursor-pointer flex-col justify-center rounded-md border px-3 py-2 transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg
                ${checked ? TONE[o.value].ring : 'border-border-subtle bg-surface-2 hover:border-border-strong'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <input type='radio' name={name} value={o.value} checked={checked} disabled={disabled} onChange={() => onChange(o.value)} className='sr-only' />
              <span className='flex min-w-0 items-center gap-2'>
                <span aria-hidden='true' className={`h-3 w-3 shrink-0 rounded-full border-2 ${checked ? TONE[o.value].dot : 'border-border-strong'}`} />
                <span className={`truncate text-body-sm font-semibold ${checked ? TONE[o.value].text : 'text-fg'}`}>{o.label}</span>
              </span>
              {o.p != null && <span className='ml-5 text-caption tabular text-fg-muted'>{formatProbability(o.p)}</span>}
              {extra[o.value] && <span className='ml-5 text-caption text-fg-muted'>{extra[o.value]}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export const AmountField = ({ label = 'Amount', value, onChange, max, disabled, hint, quickAdds = [10, 25, 100], id }) => {
  const autoId = useId();
  const inputId = id || autoId;
  const hintId = `${inputId}-hint`;
  const current = Number(value) || 0;
  return (
    <div>
      <label htmlFor={inputId} className='field-label'>
        {label}
      </label>
      <div className='relative'>
        <span className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2'>
          <Coin size={16} />
        </span>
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
          className='input pl-9 text-right text-num-lg font-semibold tabular'
        />
      </div>
      {quickAdds.length > 0 && (
        <div className='mt-2 flex gap-2'>
          {quickAdds.map((n) => (
            <button
              key={n}
              type='button'
              disabled={disabled}
              onClick={() => onChange({ target: { value: String(max ? Math.min(current + n, max) : current + n) } })}
              className='btn btn-sm btn-secondary flex-1 tabular'
            >
              +{n}
            </button>
          ))}
          {max > 0 && (
            <button type='button' disabled={disabled} onClick={() => onChange({ target: { value: String(max) } })} className='btn btn-sm btn-secondary flex-1'>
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

export const SummaryRow = ({ label, children, strong = false }) => (
  <div className='flex items-baseline justify-between gap-3'>
    <dt className='text-fg-muted'>{label}</dt>
    <dd className={`tabular text-right ${strong ? 'font-semibold text-fg' : 'text-fg-secondary'}`}>{children}</dd>
  </div>
);

export const InlineAlert = ({ tone = 'error', children, ...rest }) => {
  const tones = {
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
