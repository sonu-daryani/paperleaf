import { cn } from '../../../utils/cn';

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export interface TablePaginationProps {
  /** 1-based current page */
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
  /** When true, renders nothing if there is only one page and no page-size control */
  hideWhenSinglePage?: boolean;
  /** Optional compact range text on the left after page size */
  showSummary?: boolean;
}

function getPageNumbers(currentPage: number, totalPages: number): number[] {
  const maxVisible = 5;
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  let start = Math.max(1, currentPage - 2);
  let end = Math.min(totalPages, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function TablePagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [...DEFAULT_PAGE_SIZE_OPTIONS],
  className,
  hideWhenSinglePage = false,
  showSummary = false,
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const showPageSize = Boolean(onPageSizeChange && pageSizeOptions.length > 0);

  if (hideWhenSinglePage && totalPages <= 1 && !showPageSize) {
    return null;
  }

  if (total === 0) {
    return null;
  }

  const startIndex = (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, total);
  const pages = getPageNumbers(page, totalPages);
  const canGoPrev = page > 1;
  const canGoNext = page < totalPages;

  return (
    <nav className={cn('pl-pagination w-100', className)} aria-label="Pagination">
      <div className="pl-pagination__left">
        {showPageSize && (
          <label className="pl-pagination__page-size">
            <span className="pl-pagination__page-size-label">Rows per page</span>
            <select
              className="pl-pagination__select"
              value={pageSize}
              onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
              aria-label="Rows per page"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
        {showSummary && (
          <span className="pl-pagination__summary" aria-live="polite">
            {startIndex}–{endIndex} of {total.toLocaleString()}
          </span>
        )}
      </div>

      <div className="pl-pagination__right" role="group" aria-label="Page navigation">
        <button
          type="button"
          className="pl-pagination__btn pl-pagination__btn--nav"
          onClick={() => onPageChange(page - 1)}
          disabled={!canGoPrev}
          aria-label="Previous page"
        >
          <i className="ti ti-chevron-left" aria-hidden />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            className={cn(
              'pl-pagination__btn pl-pagination__btn--page',
              page === p && 'pl-pagination__btn--active'
            )}
            onClick={() => onPageChange(p)}
            aria-label={`Page ${p}`}
            aria-current={page === p ? 'page' : undefined}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          className="pl-pagination__btn pl-pagination__btn--nav"
          onClick={() => onPageChange(page + 1)}
          disabled={!canGoNext}
          aria-label="Next page"
        >
          <i className="ti ti-chevron-right" aria-hidden />
        </button>
      </div>
    </nav>
  );
}
