import React, { useId } from 'react';

/**
 * Segmented control built on native radios, so arrow keys and screen readers work for free.
 * options: [{ value, label, icon? }]
 */
const Segmented = ({ legend, options, value, onChange, size = 'md', fill = false, hideLegend = true, className = '' }) => {
  const name = useId();
  const height = size === 'sm' ? 'h-8 text-caption' : 'h-9 text-body-sm';
  return (
    <fieldset className={`min-w-0 ${className}`}>
      <legend className={hideLegend ? 'sr-only' : 'field-label'}>{legend}</legend>
      <div className={`inline-flex ${fill ? 'w-full' : ''} rounded-md bg-surface-2 p-0.5`}>
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={`relative ${fill ? 'flex-1' : ''} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-fg rounded-[5px]`}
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
                className={`flex ${height} items-center justify-center gap-1.5 rounded-[5px] px-3 font-medium whitespace-nowrap transition-colors duration-fast
                  ${checked ? 'bg-surface-1 text-fg shadow-[0_0_0_1px_rgb(var(--border-subtle))]' : 'text-fg-muted hover:text-fg'}`}
              >
                {option.icon}
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export default Segmented;
