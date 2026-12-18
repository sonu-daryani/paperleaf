import type { UIEvent } from 'react';
import type { InfiniteScrollProps } from '../components/molecules/Autocomplete';

/** Subset passed to listbox / autocomplete helpers. */
export interface InfiniteScrollControl {
  hasMore: boolean;
  loadMore: () => void;
  loading: boolean;
  loadingMore?: boolean;
}

/** Matches backend paginated list responses. */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  total_pages: number;
  page_size?: number;
}

export type PaginatedList<T> = T[] | PaginatedResponse<T>;

export const INFINITE_SCROLL_DEFAULT_LIMIT = 20;
export const INFINITE_SCROLL_DIRECTORY_LIMIT = 50;
export const INFINITE_SCROLL_THRESHOLD = 0.8;

export function normalizePaginatedResponse<T>(response: PaginatedList<T>): PaginatedResponse<T> | T[] {
  if (Array.isArray(response)) {
    return response;
  }
  if (response && typeof response === 'object' && Array.isArray(response.items)) {
    return response;
  }
  return { items: [], total: 0, page: 1, total_pages: 0 };
}

export function toAutocompleteInfiniteScrollProps(
  scroll: InfiniteScrollControl
): InfiniteScrollProps {
  return {
    hasMore: scroll.hasMore,
    onLoadMore: scroll.loadMore,
    loading: scroll.loading || scroll.loadingMore,
  };
}

export function shouldLoadMoreOnScroll(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
  hasMore: boolean,
  loading: boolean,
  threshold: number = INFINITE_SCROLL_THRESHOLD
): boolean {
  if (!hasMore || loading || scrollHeight <= 0) {
    return false;
  }
  return (scrollTop + clientHeight) / scrollHeight > threshold;
}

/** Listbox `onScroll` handler for MUI Autocomplete infinite scroll. */
export function createListboxScrollHandler(
  scroll: InfiniteScrollControl | null | undefined,
  threshold: number = INFINITE_SCROLL_THRESHOLD
): (event: UIEvent<HTMLUListElement>) => void {
  return (event) => {
    if (!scroll) return;
    const target = event.currentTarget;
    const loading = Boolean(scroll.loading || scroll.loadingMore);
    if (
      shouldLoadMoreOnScroll(
        target.scrollTop,
        target.scrollHeight,
        target.clientHeight,
        scroll.hasMore,
        loading,
        threshold
      )
    ) {
      scroll.loadMore();
    }
  };
}
