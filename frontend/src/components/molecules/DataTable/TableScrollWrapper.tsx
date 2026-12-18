import { cn } from '../../../utils/cn';
import {
  resolveTableMaxHeight,
  PL_TABLE_SCROLL_HEIGHT_MODAL,
} from './tableLayout';

interface TableScrollWrapperProps {
  children: React.ReactNode;
  /** Max height for vertical scroll. Omit with viewportScroll for defaults. */
  maxHeight?: string | number;
  /** Use viewport-based height when maxHeight is omitted. Set false in modals with maxHeight. */
  viewportScroll?: boolean;
  /** Use modal-sized viewport height (shorter). */
  modal?: boolean;
  className?: string;
}

/**
 * Wraps any table (or content) for horizontal + vertical scroll with sticky header support.
 */
export function TableScrollWrapper({
  children,
  maxHeight,
  viewportScroll = true,
  modal = false,
  className,
}: TableScrollWrapperProps) {
  const resolved =
    maxHeight ??
    (modal ? PL_TABLE_SCROLL_HEIGHT_MODAL : resolveTableMaxHeight(undefined, viewportScroll));

  const style = resolved
    ? {
        maxHeight: typeof resolved === 'number' ? `${resolved}px` : resolved,
        overflowY: 'auto' as const,
      }
    : undefined;

  return (
    <div
      className={cn(
        'pl-datatable-scroll pl-scroll-hide overflow-x-auto rounded-lg border border-gray-200 bg-white',
        className
      )}
      style={style}
    >
      {children}
    </div>
  );
}

