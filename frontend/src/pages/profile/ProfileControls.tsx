import Icon from '../../components/ui/Icon';
import { InlineAlert } from '../../components/trade/TradeFields';
import { RangePager } from '../../components/layouts/profile/ProfileKit';
import type {
  ChangeEventHandler,
  Dispatch,
  ReactNode,
  SetStateAction,
} from 'react';

interface PageInfo {
  start: number;
  total: number;
  rows: unknown[];
  hasPrevious: boolean;
  hasNext: boolean;
}

interface SearchFieldProps {
  id: string;
  label: ReactNode;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
  placeholder: string;
  busy?: boolean;
}

export const ErrorMessage = ({ message }: { message: ReactNode }) => <InlineAlert>{message}</InlineAlert>;

export const SearchField = ({ id, label, value, onChange, placeholder, busy }: SearchFieldProps) => (
  <div>
    <label htmlFor={id} className='field-label'>
      {label}
    </label>
    <div className='relative'>
      <Icon name='search' size={16} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted' />
      <input id={id} type='search' value={value} onChange={onChange} placeholder={placeholder} className='input pl-9 pr-9' />
      {busy && <span aria-hidden='true' className='absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-border-subtle border-t-fg-secondary' />}
    </div>
  </div>
);

export const EmptyNote = ({ children }: { children?: ReactNode }) => <p className='panel panel-pad py-10 text-center text-body-sm text-fg-muted'>{children}</p>;

export const ProfilePaginationControls = ({ label, pageInfo, onPageChange }: { label: string; pageInfo: PageInfo; onPageChange: Dispatch<SetStateAction<number>> }) => (
  <RangePager
    label={label}
    start={pageInfo.start}
    count={pageInfo.rows.length}
    total={pageInfo.total}
    hasPrevious={pageInfo.hasPrevious}
    hasNext={pageInfo.hasNext}
    onPrevious={() => onPageChange((current) => Math.max(0, current - 1))}
    onNext={() => onPageChange((current) => current + 1)}
  />
);
