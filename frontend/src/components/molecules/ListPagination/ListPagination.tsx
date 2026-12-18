import { cn } from '../../../utils/cn';
import { TablePagination, DEFAULT_PAGE_SIZE_OPTIONS } from '../TablePagination';

export interface ListPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

/** Grid/list pagination — full-width bar with page size (left) and page nav (right). */
export function ListPagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [...DEFAULT_PAGE_SIZE_OPTIONS],
  className,
}: ListPaginationProps) {
  return (
    <TablePagination
      page={page}
      pageSize={pageSize}
      total={total}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      pageSizeOptions={pageSizeOptions}
      hideWhenSinglePage={!onPageSizeChange}
      className={cn('pl-pagination--bar', className)}
    />
  );
}
