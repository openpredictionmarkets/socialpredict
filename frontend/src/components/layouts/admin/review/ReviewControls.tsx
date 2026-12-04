import { reviewPageSize } from './reviewUtils';
import type { ReactNode } from 'react';

interface ReviewSearchBoxProps {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  loading?: boolean;
}

interface ReviewPaginationControlsProps {
  page: number;
  visibleCount: number;
  totalCount: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  loading?: boolean;
}

const reviewPaginationButtonClass = 'btn btn-sm btn-secondary';

export const ReviewSearchBox = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  loading = false,
}: ReviewSearchBoxProps) => (
  <div className="grid gap-1.5">
    <label htmlFor={id} className="text-body-sm font-medium text-fg">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="input pr-10"
      />
      {loading && (
        <div aria-hidden="true" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-border-strong border-t-fg" />
      )}
    </div>
  </div>
);

export const ReviewPaginationControls = ({
  page,
  visibleCount,
  totalCount,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  loading = false,
}: ReviewPaginationControlsProps) => {
  const start = totalCount > 0 ? page * reviewPageSize + 1 : 0;
  const end = totalCount > 0 ? page * reviewPageSize + visibleCount : 0;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="text-caption text-fg-muted tabular">
        Showing page {page + 1}
        <span className="ml-1.5 text-fg-secondary">
          {totalCount > 0 ? `(${start}-${end} of ${totalCount})` : '(0 results)'}
        </span>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={loading || !hasPrevious}
          onClick={onPrevious}
          className={reviewPaginationButtonClass}
        >
          Previous
        </button>
        <button
          type="button"
          disabled={loading || !hasNext}
          onClick={onNext}
          className={reviewPaginationButtonClass}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export const ReviewNotices = ({ error, success }: { error: string; success: string }) => (
  <>
    {error && (
      <div role="alert" className="rounded-md border border-no/40 bg-no-subtle px-3 py-2.5 text-body-sm text-fg">
        {error}
      </div>
    )}
    {success && (
      <div role="status" className="rounded-md border border-yes/40 bg-yes-subtle px-3 py-2.5 text-body-sm text-fg">
        {success}
      </div>
    )}
  </>
);
