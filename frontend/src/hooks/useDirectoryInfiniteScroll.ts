import { useMemo } from 'react';
import { directoryApi, type Branch, type SubCentre, type Zone } from '../services/directoryApi';
import { locationsApi, type State } from '../services/locationsApi';
import {
  useInfiniteScroll,
  type InfiniteScrollResult,
  type UseInfiniteScrollOptions,
} from './useInfiniteScroll';
import { INFINITE_SCROLL_DIRECTORY_LIMIT, normalizePaginatedResponse } from './infiniteScrollUtils';
import type { AutocompleteOption } from '../components/molecules/Autocomplete';

type DirectoryScrollOptions = {
  enabled?: boolean;
  limit?: number;
  dependencies?: unknown[];
  loadAllPages?: boolean;
};

export function useDirectoryBranchesInfiniteScroll(
  options: DirectoryScrollOptions & {
    subCentreId?: string;
    search?: string;
  } = {}
): InfiniteScrollResult<Branch> {
  const {
    subCentreId,
    search = '',
    enabled = true,
    limit = INFINITE_SCROLL_DIRECTORY_LIMIT,
    dependencies = [],
    loadAllPages,
  } = options;

  return useInfiniteScroll<Branch>({
    fetchFn: async (page, pageLimit) => {
      const response = await directoryApi.getBranches(
        page,
        pageLimit,
        subCentreId || undefined,
        search.trim() || undefined
      );
      return normalizePaginatedResponse(response);
    },
    limit,
    enabled,
    dependencies: [subCentreId, search, ...dependencies],
    loadAllPages,
  });
}

export function useDirectorySubcentresInfiniteScroll(
  options: DirectoryScrollOptions & {
    zoneId?: string;
    search?: string;
  } = {}
): InfiniteScrollResult<SubCentre> {
  const {
    zoneId,
    search = '',
    enabled = true,
    limit = INFINITE_SCROLL_DIRECTORY_LIMIT,
    dependencies = [],
    loadAllPages,
  } = options;

  return useInfiniteScroll<SubCentre>({
    fetchFn: async (page, pageLimit) => {
      const response = await directoryApi.getSubCentres(
        page,
        pageLimit,
        zoneId || undefined,
        search.trim() || undefined
      );
      return normalizePaginatedResponse(response);
    },
    limit,
    enabled,
    dependencies: [zoneId, search, ...dependencies],
    loadAllPages,
  });
}

export function useDirectoryZonesInfiniteScroll(
  options: DirectoryScrollOptions & {
    stateId?: string;
    search?: string;
  } = {}
): InfiniteScrollResult<Zone> {
  const {
    stateId,
    search = '',
    enabled = true,
    limit = 20,
    dependencies = [],
    loadAllPages,
  } = options;

  return useInfiniteScroll<Zone>({
    fetchFn: async (page, pageLimit) => {
      if (!stateId) {
        return { items: [], total: 0, page: 1, total_pages: 0 };
      }
      const response = await directoryApi.getZones(page, pageLimit, stateId, search.trim() || undefined);
      return normalizePaginatedResponse(response);
    },
    limit,
    enabled: enabled && !!stateId,
    dependencies: [stateId, search, ...dependencies],
    loadAllPages,
  });
}

export function useLocationStatesInfiniteScroll(
  options: DirectoryScrollOptions & {
    countryId?: string;
    search?: string;
  } = {}
): InfiniteScrollResult<State> {
  const {
    countryId,
    search = '',
    enabled = true,
    limit = 20,
    dependencies = [],
    loadAllPages,
  } = options;

  return useInfiniteScroll<State>({
    fetchFn: async (page, pageLimit) => {
      if (!countryId) {
        return { items: [], total: 0, page: 1, total_pages: 0 };
      }
      const response = await locationsApi.getStates(page, pageLimit, countryId, search.trim() || undefined);
      return normalizePaginatedResponse(response);
    },
    limit,
    enabled: enabled && !!countryId,
    dependencies: [countryId, search, ...dependencies],
    loadAllPages,
  });
}

function branchLabel(b: Branch): string {
  const name = b.name?.trim();
  const code = b.code?.trim();
  if (name && code) return `${name} (${code})`;
  return name || code || String(b.id);
}

function subcentreLabel(s: SubCentre): string {
  const name = s.name?.trim();
  const code = s.code?.trim();
  if (name && code) return `${name} (${code})`;
  return name || code || String(s.id);
}

/** Options for branch/subcentre autocompletes from infinite scroll data. */
export function mapBranchesToAutocompleteOptions(
  branches: Branch[],
  includeAllOption?: AutocompleteOption
): AutocompleteOption[] {
  const loaded = branches.map((b) => ({ value: String(b.id), label: branchLabel(b) }));
  return includeAllOption ? [includeAllOption, ...loaded] : loaded;
}

export function mapSubcentresToAutocompleteOptions(
  subcentres: SubCentre[],
  includeAllOption?: AutocompleteOption
): AutocompleteOption[] {
  const loaded = subcentres.map((s) => ({ value: String(s.id), label: subcentreLabel(s) }));
  return includeAllOption ? [includeAllOption, ...loaded] : loaded;
}

/**
 * @deprecated Prefer API display names (e.g. payment ledger `entityBranchName`).
 * Only loads the first page per directory — does not prefetch every branch/subcentre.
 */
export function useDirectoryEntityMaps(enabled = true) {
  const branchesScroll = useDirectoryBranchesInfiniteScroll({
    enabled,
    limit: INFINITE_SCROLL_DIRECTORY_LIMIT,
    loadAllPages: false,
  });
  const subcentresScroll = useDirectorySubcentresInfiniteScroll({
    enabled,
    limit: INFINITE_SCROLL_DIRECTORY_LIMIT,
    loadAllPages: false,
  });

  const branchIdToName = useMemo(() => {
    const map: Record<string, string> = {};
    branchesScroll.data.forEach((b) => {
      map[String(b.id)] = branchLabel(b);
    });
    return map;
  }, [branchesScroll.data]);

  const subcentreIdToName = useMemo(() => {
    const map: Record<string, string> = {};
    subcentresScroll.data.forEach((s) => {
      map[String(s.id)] = subcentreLabel(s);
    });
    return map;
  }, [subcentresScroll.data]);

  return {
    branchIdToName,
    subcentreIdToName,
    loading: branchesScroll.loading || subcentresScroll.loading,
    error: branchesScroll.error || subcentresScroll.error,
  };
}

export type { UseInfiniteScrollOptions };
