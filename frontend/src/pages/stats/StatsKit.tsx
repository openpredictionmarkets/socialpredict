import Icon from '../../components/ui/Icon';
import { CHIP_CLASS, CoinAmount } from '../../components/ui/Market';
import { InlineAlert } from '../../components/trade/TradeFields';
import LoginModalButton from '../../components/modals/login/LoginModalClick';
import type { ReactNode } from 'react';

interface MetricCardProps {
  title: ReactNode;
  value: ReactNode;
  formula?: string;
  explanation?: ReactNode;
  onToggleFormula?: () => void;
  showFormula?: boolean;
  colorClass?: string;
  isTotal?: boolean;
  isStatus?: boolean;
  coins?: boolean;
}

export const ReportingNotice = ({ message, loginRequired, errorLabel }: { message: string; loginRequired: boolean; errorLabel: string }) =>
  loginRequired ? (
    <div className='panel panel-pad flex flex-col items-center gap-3 py-8 text-center'>
      <Icon name='lock' size={22} className='text-fg-muted' />
      <p className='text-body-sm text-fg-secondary'>{message}</p>
      <LoginModalButton className='btn btn-secondary btn-sm'>Log in</LoginModalButton>
    </div>
  ) : (
    <InlineAlert>
      {errorLabel}: {message}
    </InlineAlert>
  );

export const MetricCard = ({ title, value, formula, explanation, onToggleFormula, showFormula, colorClass = 'text-fg', isTotal = false, isStatus = false, coins = true }: MetricCardProps) => {
  const display = isStatus || typeof value !== 'number' ? value : coins ? <CoinAmount value={value} /> : value.toLocaleString();
  return (
    <div className={`rounded-2xl border border-border-subtle bg-surface-1 p-5 ${isTotal ? 'sm:col-span-full' : ''}`}>
      <p className='text-body-sm text-fg-secondary'>{title}</p>
      <p className={`mt-1 font-bold tabular ${isTotal ? 'text-h1' : 'text-h2'} ${colorClass}`}>{display}</p>
      {explanation && <p className='mt-1 text-caption text-fg-muted'>{explanation}</p>}
      {formula && (
        <button type='button' onClick={onToggleFormula} aria-expanded={Boolean(showFormula)} className='link mt-2 inline-flex items-center gap-1 text-caption'>
          <Icon name='chevronDown' size={14} className={`transition-transform ${showFormula ? 'rotate-180' : ''}`} />
          {showFormula ? 'Hide formula' : 'Show formula'}
        </button>
      )}
      {formula && showFormula && <p className='mt-2 rounded-sm bg-surface-2 px-2 py-1.5 font-mono text-caption text-fg-secondary wrap-anywhere'>{formula}</p>}
    </div>
  );
};

export const MetricGroup = ({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode }) => (
  <section className='space-y-3'>
    <div>
      <h3 className='section-title'>{title}</h3>
      {subtitle && <p className='text-caption text-fg-muted'>{subtitle}</p>}
    </div>
    <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>{children}</div>
  </section>
);

export const SectionHeader = ({ title, beta, action, children }: { title: ReactNode; beta?: boolean; action?: ReactNode; children?: ReactNode }) => (
  <div className='space-y-3'>
    <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
      <div className='space-y-1'>
        <h2 className='flex flex-wrap items-center gap-2 text-[1.375rem] font-bold tracking-[-0.02em] text-fg'>
          {title}
          {beta && <span className={CHIP_CLASS.warning}>Beta</span>}
        </h2>
        {children && <p className='max-w-prose text-body-sm text-fg-secondary'>{children}</p>}
      </div>
      {action}
    </div>
  </div>
);

export const ComputePrompt = ({ children }: { children?: ReactNode }) => <p className='panel panel-pad py-10 text-center text-body-sm text-fg-muted'>{children}</p>;
