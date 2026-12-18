export {
  useInfiniteScroll,
  type InfiniteScrollResult,
  type InfiniteScrollFetchFn,
  type UseInfiniteScrollOptions,
  type PaginatedList,
  type PaginatedResponse,
  INFINITE_SCROLL_DEFAULT_LIMIT,
  INFINITE_SCROLL_DIRECTORY_LIMIT,
  INFINITE_SCROLL_THRESHOLD,
  normalizePaginatedResponse,
  toAutocompleteInfiniteScrollProps,
  createListboxScrollHandler,
  shouldLoadMoreOnScroll,
} from './useInfiniteScroll';

export {
  useDirectoryBranchesInfiniteScroll,
  useDirectorySubcentresInfiniteScroll,
  useDirectoryZonesInfiniteScroll,
  useLocationStatesInfiniteScroll,
  useDirectoryEntityMaps,
  mapBranchesToAutocompleteOptions,
  mapSubcentresToAutocompleteOptions,
} from './useDirectoryInfiniteScroll';
