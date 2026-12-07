const paginationButtonClass = 'btn btn-sm btn-secondary';

interface UserQueuePagerProps {
  page: number;
  pageSize: number;
  visibleCount: number;
  hasNext: boolean;
  loading: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export const UserQueuePager = ({ page, pageSize, visibleCount, hasNext, loading, onPrevious, onNext }: UserQueuePagerProps) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-2.5">
    <div className="text-caption text-fg-muted tabular">
      Showing page {page + 1}
      {visibleCount > 0 && (
        <span className="ml-1.5 text-fg-secondary">
          ({page * pageSize + 1}-{page * pageSize + visibleCount})
        </span>
      )}
    </div>
    <div className="flex gap-2">
      <button
        type="button"
        disabled={loading || page === 0}
        onClick={onPrevious}
        className={paginationButtonClass}
      >
        Previous
      </button>
      <button
        type="button"
        disabled={loading || !hasNext}
        onClick={onNext}
        className={paginationButtonClass}
      >
        Next
      </button>
    </div>
  </div>
);
