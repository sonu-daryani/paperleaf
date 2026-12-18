import { Navigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../utils/paths';
import type { DirectoryTabId } from '../utils/directoryTabs';

const LOCATION_TABS = new Set(['countries', 'states', 'districts']);

/** Legacy route — redirects into Directory with the matching tab. */
export const LocationsPage = () => {
  const [searchParams] = useSearchParams();
  const tabRaw = searchParams.get('tab') || 'countries';
  const tab: DirectoryTabId = LOCATION_TABS.has(tabRaw) ? (tabRaw as DirectoryTabId) : 'countries';
  return <Navigate to={`${ROUTES.DIRECTORY}?tab=${tab}`} replace />;
};
