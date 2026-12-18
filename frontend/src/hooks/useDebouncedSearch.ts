import { useEffect, useState } from 'react';
import { useDebounce } from './useDebounce';

/** Default delay for server-side search / filter text (ms). */
export const SEARCH_DEBOUNCE_MS = 400;

/**
 * Controlled search input with a debounced value for API queries.
 * Resets page to 1 when the debounced term changes (pass setPage from the caller).
 */
export function useDebouncedSearch(delay: number = SEARCH_DEBOUNCE_MS) {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, delay);

  return {
    searchInput,
    debouncedSearch,
    setSearchInput,
    clearSearch: () => setSearchInput(''),
  };
}

/** Call in parent: useEffect(() => setPage(1), [debouncedSearch]); */
export function useResetPageOnDebouncedSearch(
  debouncedSearch: string,
  setPage: (page: number) => void
) {
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, setPage]);
}
