import { FormSection } from './FormSection';

export type MarketType = 'binary' | 'group';

interface MarketTypeOption {
  value: MarketType;
  title: string;
  detail: string;
}

const MARKET_TYPES: MarketTypeOption[] = [
  { value: 'binary', title: 'Yes / No', detail: 'One question with two outcomes.' },
  { value: 'group', title: 'Multiple choice', detail: 'Several answers, each traded as its own Yes / No market.' },
];

const TypeCard = ({ option, checked, onChange }: { option: MarketTypeOption; checked: boolean; onChange: (value: MarketType) => void }) => (
  <label
    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg ${
      checked ? 'border-fg bg-surface-2' : 'border-border-subtle hover:border-border-strong'
    }`}
  >
    <input type='radio' name='market-type' value={option.value} checked={checked} onChange={() => onChange(option.value)} className='sr-only' />
    <span aria-hidden='true' className={`mt-1 h-3 w-3 shrink-0 rounded-full border-2 ${checked ? 'border-fg bg-fg' : 'border-border-strong'}`} />
    <span>
      <span className='block text-body-sm font-semibold text-fg'>{option.title}</span>
      <span className='block text-caption text-fg-muted'>{option.detail}</span>
    </span>
  </label>
);

export const MarketTypeSection = ({ value, onChange }: { value: MarketType; onChange: (value: MarketType) => void }) => (
  <FormSection title='Market type'>
    <fieldset>
      <legend className='sr-only'>Market type</legend>
      <div className='grid gap-3 sm:grid-cols-2'>
        {MARKET_TYPES.map((option) => (
          <TypeCard key={option.value} option={option} checked={value === option.value} onChange={onChange} />
        ))}
      </div>
    </fieldset>
  </FormSection>
);
