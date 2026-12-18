import { ROUTES } from './paths';
import type { DirectoryTabId } from './directoryTabs';

export { DIRECTORY_TABS, type DirectoryTabId } from './directoryTabs';

/** Query values are public entity ids (UUID strings); backend also accepts numeric id strings. */
export interface DirectoryUrlParams {
  tab: DirectoryTabId;
  countryId?: string;
  stateId?: string;
  zoneId?: string;
  subCentreId?: string;
}

export function parseDirectoryParams(searchParams: URLSearchParams): DirectoryUrlParams {
  const tabRaw = searchParams.get('tab') || 'countries';
  const tab = tabRaw as DirectoryTabId;
  const raw = (k: string): string | undefined => {
    const v = searchParams.get(k);
    if (v == null || v === '') return undefined;
    return v;
  };
  return {
    tab,
    countryId: raw('countryId'),
    stateId: raw('stateId'),
    zoneId: raw('zoneId'),
    subCentreId: raw('subCentreId'),
  };
}

export function buildDirectorySearch(p: DirectoryUrlParams): string {
  const params = new URLSearchParams();
  params.set('tab', p.tab);
  if (p.countryId != null) params.set('countryId', p.countryId);
  if (p.stateId != null) params.set('stateId', p.stateId);
  if (p.zoneId != null) params.set('zoneId', p.zoneId);
  if (p.subCentreId != null) params.set('subCentreId', p.subCentreId);
  return params.toString();
}

export function directoryUrl(p: DirectoryUrlParams): string {
  return `${ROUTES.DIRECTORY}?${buildDirectorySearch(p)}`;
}

/** When switching directory section via sidebar, keep only IDs relevant to that level. */
export function pruneParamsForTab(newTab: DirectoryTabId, current: DirectoryUrlParams): DirectoryUrlParams {
  const { countryId, stateId, zoneId, subCentreId } = current;
  switch (newTab) {
    case 'countries':
      return { tab: 'countries' };
    case 'states':
      return { tab: 'states', ...(countryId != null ? { countryId } : {}) };
    case 'zones':
      return {
        tab: 'zones',
        ...(countryId != null ? { countryId } : {}),
        ...(stateId != null ? { stateId } : {}),
      };
    case 'subcentres':
      return {
        tab: 'subcentres',
        ...(countryId != null ? { countryId } : {}),
        ...(stateId != null ? { stateId } : {}),
        ...(zoneId != null ? { zoneId } : {}),
      };
    case 'branches':
      return {
        tab: 'branches',
        ...(countryId != null ? { countryId } : {}),
        ...(stateId != null ? { stateId } : {}),
        ...(zoneId != null ? { zoneId } : {}),
        ...(subCentreId != null ? { subCentreId } : {}),
      };
    case 'districts':
    case 'postalcodes':
      return { tab: newTab };
    default:
      return { tab: newTab };
  }
}
