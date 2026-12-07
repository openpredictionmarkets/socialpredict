import { useState } from 'react';
import Icon from '../../../ui/Icon';
import MarketTagChips, { MARKET_TAG_COLOR_OPTIONS } from '../../../markets/MarketTagChips';

export const ColorKeyPicker = ({ value, onChange }: { value: string; onChange: (colorKey: string) => void }) => {
  const [open, setOpen] = useState(false);
  const selectedOption = MARKET_TAG_COLOR_OPTIONS.find((option) => option.key === value)
    || MARKET_TAG_COLOR_OPTIONS[0];
  const previewTag = (option: (typeof MARKET_TAG_COLOR_OPTIONS)[number]) => ({
    slug: option.key,
    displayName: option.label,
    colorKey: option.key,
    description: option.label,
  });

  const chooseColor = (colorKey: string) => {
    onChange(colorKey);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="input flex items-center justify-between gap-3 text-left"
      >
        <MarketTagChips tags={[previewTag(selectedOption)]} />
        <Icon name="chevronDown" size={16} className="shrink-0 text-fg-muted" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="listbox"
          aria-label="Market tag color key"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-md border border-border-strong bg-surface-1 p-1 shadow-[0_8px_24px_rgb(0_0_0/0.25)]"
        >
          {MARKET_TAG_COLOR_OPTIONS.map((option) => {
            const selected = option.key === selectedOption.key;
            return (
              <button
                key={option.key}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => chooseColor(option.key)}
                className={`grid w-full gap-1 rounded-sm px-3 py-2 text-left transition-colors duration-fast hover:bg-surface-2 ${
                  selected ? 'bg-surface-2 ring-1 ring-border-strong' : ''
                }`}
              >
                <MarketTagChips tags={[previewTag(option)]} />
                <span className="font-mono text-caption text-fg-muted">{option.key}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
