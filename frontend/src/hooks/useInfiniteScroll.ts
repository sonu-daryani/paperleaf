import { useState, useEffect, useCallback, useRef } from 'react';
import { normalizePaginatedResponse, type PaginatedList } from './infiniteScrollUtils';

export type { PaginatedList, PaginatedResponse } from './infiniteScrollUtils';
export {
  INFINITE_SCROLL_DEFAULT_LIMIT,
  INFINITE_SCROLL_DIRECTORY_LIMIT,
  INFINITE_SCROLL_THRESHOLD,
  normalizePaginatedResponse,
  toAutocompleteInfiniteScrollProps,
  createListboxScrollHandler,
  shouldLoadMoreOnScroll,
  type InfiniteScrollControl,
} from './infiniteScrollUtils';

export type InfiniteScrollFetchFn<T> = (
  page: number,
  limit: number
) => Promise<PaginatedList<T>>;

export interface UseInfiniteScrollOptions<T> {
  fetchFn: InfiniteScrollFetchFn<T>;
  limit?: number;
  enabled?: boolean;
  /** Refetch page 1 when these change (e.g. search text, parent filter id). */
  dependencies?: unknown[];
  transformData?: (data: T[]) => T[];
  /** Sequentially load remaining pages after the first (e.g. build id→name maps). */
  loadAllPages?: boolean;
}

export interface InfiniteScrollResult<T> {
  data: T[];
  loading: boolean;
  /** True while fetching page 2+ */
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => void;
  refresh: () => void;
  reset: () => void;
}

const DEFAULT_LIMIT = 20;

/**
 * Paginated infinite scroll: loads page 1 on mount / when dependencies change,
 * appends on `loadMore`. Works with array or `{ items, total_pages }` API responses.
 */
export function useInfiniteScroll<T>({
  fetchFn,
  limit = DEFAULT_LIMIT,
  enabled = true,
  dependencies = [],
  transformData,
  loadAllPages = false,
}: UseInfiniteScrollOptions<T>): InfiniteScrollResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const abortControllerRef = useRef<AbortController | null>(null);
  const fetchFnRef = useRef(fetchFn);
  fetchFnRef.current = fetchFn;

  const fetchData = useCallback(
    async (page: number, append: boolean) => {
      if (!enabled) return;

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const response = await fetchFnRef.current(page, limit);
        const normalized = normalizePaginatedResponse(response);

        let items: T[];
        if (Array.isArray(normalized)) {
          items = normalized;
          setHasMore(items.length === limit);
        } else {
          items = normalized.items;
          const totalPages = normalized.total_pages ?? 1;
          setHasMore(page < totalPages);
        }

        const transformedItems = transformData ? transformData(items) : items;

        if (append) {
          setData((prev) => [...prev, ...transformedItems]);
        } else {
          setData(transformedItems);
        }
        setCurrentPage(page);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        const message = err instanceof Error ? err.message : 'Failed to load data';
        setError(message);
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        abortControllerRef.current = null;
      }
    },
    [enabled, limit, transformData]
  );

  const fetchDataRef = useRef(fetchData);
  fetchDataRef.current = fetchData;

  useEffect(() => {
    if (!enabled) return;
    setCurrentPage(1);
    setHasMore(true);
    fetchDataRef.current(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dependencies is the intentional refetch list
  }, [enabled, ...dependencies]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || !enabled) return;
    fetchData(currentPage + 1, true);
  }, [loading, loadingMore, hasMore, enabled, currentPage, fetchData]);

  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;

  useEffect(() => {
    if (!loadAllPages || !enabled || loading || loadingMore || !hasMore) return;
    loadMoreRef.current();
  }, [loadAllPages, enabled, loading, loadingMore, hasMore, data.length]);

  const refresh = useCallback(() => {
    setCurrentPage(1);
    setHasMore(true);
    setData([]);
    fetchData(1, false);
  }, [fetchData]);

  const reset = useCallback(() => {
    setData([]);
    setCurrentPage(1);
    setHasMore(true);
    setError(null);
    setLoading(false);
    setLoadingMore(false);
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  return {
    data,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    refresh,
    reset,
  };
}
