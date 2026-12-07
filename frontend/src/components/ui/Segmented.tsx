import React, { useId } from 'react';
import type { ReactNode } from 'react';

export interface SegmentedOption<Value extends string | number> {
  value: Value;
  label: ReactNode;
  icon?: ReactNode;
}

interface SegmentedProps<Value extends string | number> {
  legend: ReactNode;
  options: SegmentedOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  size?: 'sm' | 'md';
  fill?: boolean;
  hideLegend?: boolean;
  className?: string;
}

/**
 * Segmented control built on native radios, so arrow keys and screen readers work for free.
 * options: [{ value, label, icon? }]
 */
const Segmented = <Value extends string | number>({ legend, options, value, onChange, size = 'md', fill = false, hideLegend = true, className = '' }: SegmentedProps<Value>) => {
  const name = useId();
  const height = size === 'sm' ? 'h-8 text-caption' : 'h-9 text-body-sm';
  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend className={hideLegend ? 'sr-only' : 'field-label'}>{legend}</legend>
      <div className={`inline-flex max-w-full ${fill ? 'w-full' : ''} rounded-full bg-surface-2 p-1`}>
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={`relative min-w-0 ${fill ? 'flex-1' : ''} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-fg rounded-full`}
            >
              <input
                type='radio'
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className='peer sr-only'
              />
              <span
                className={`flex ${height} items-center justify-center ${fill ? 'gap-1 px-1.5' : 'gap-1.5 px-3'} rounded-full font-semibold whitespace-nowrap transition-colors duration-fast
                  ${checked ? 'bg-surface-1 text-fg shadow-[0_0_0_1px_rgb(var(--border-subtle))]' : 'text-fg-muted hover:text-fg'}`}
              >
                {option.icon}
                <span className='truncate'>{option.label}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export default Segmented;
