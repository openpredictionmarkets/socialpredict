import type { ReactNode } from 'react';

interface ToggleCardProps {
  title: ReactNode;
  description: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const ToggleCard = ({ title, description, checked, onChange }: ToggleCardProps) => (
  <label className={`flex cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors duration-fast ${
    checked
      ? 'border-fg bg-surface-2'
      : 'border-border-subtle bg-surface-1 hover:border-border-strong'
  }`}>
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      className='mt-0.5 h-4 w-4 shrink-0 accent-accent'
    />
    <span>
      <span className="block font-semibold text-fg">{title}</span>
      <span className='mt-1 block text-body-sm text-fg-secondary'>{description}</span>
    </span>
  </label>
);

export const Pill = ({ children }: { children?: ReactNode }) => (
  <span className='inline-flex max-w-full items-center rounded-sm bg-surface-3 px-2 py-0.5 font-mono text-caption text-fg-secondary wrap-anywhere'>
    {children}
  </span>
);

export const Field = ({ label, children, className = '' }: { label: ReactNode; children?: ReactNode; className?: string }) => (
  <label className={`grid min-w-0 gap-1.5 text-body-sm font-medium text-fg ${className}`}>
    {label}
    {children}
  </label>
);

export const textInputClass = 'input min-w-0 font-normal';
