import { useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PermissionGuard } from '../components/PermissionGuard';
import { CountriesTab, StatesTab, DistrictsTab, PostalCodesTab } from '../features/locations/components';
import { ZonesTab, SubCentresTab, BranchesTab } from '../features/directory/components';
import { usePermission } from '../hooks/usePermissions';
import {
  COUNTRY_PERMISSIONS,
  STATE_PERMISSIONS,
  DISTRICT_PERMISSIONS,
  POSTALCODE_PERMISSIONS,
  ZONE_PERMISSIONS,
  SUBCENTRE_PERMISSIONS,
  BRANCH_PERMISSIONS,
} from '../utils/permissions';
import {
  DIRECTORY_TABS,
  parseDirectoryParams,
  buildDirectorySearch,
  pruneParamsForTab,
  type DirectoryTabId,
} from '../utils/directoryNavigation';
import { ROUTES } from '../utils/paths';
import type { RootState } from '../app/store';
import { PageHeader } from '../components/page-layout';

type TabId = DirectoryTabId;

export const DirectoryPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  const urlParams = useMemo(() => parseDirectoryParams(searchParams), [searchParams]);

  const hasCountry = usePermission(COUNTRY_PERMISSIONS.READ);
  const hasState = usePermission(STATE_PERMISSIONS.READ);
  const hasZone = usePermission(ZONE_PERMISSIONS.READ);
  const hasSubcentre = usePermission(SUBCENTRE_PERMISSIONS.READ);
  const hasBranch = usePermission(BRANCH_PERMISSIONS.READ);
  const hasDistrict = usePermission(DISTRICT_PERMISSIONS.READ);
  const hasPostal = usePermission(POSTALCODE_PERMISSIONS.READ);

  const permMap: Record<TabId, boolean> = {
    countries: hasCountry,
    states: hasState,
    zones: hasZone,
    subcentres: hasSubcentre,
    branches: hasBranch,
    districts: hasDistrict,
    postalcodes: hasPostal,
  };

  const availableTabs = useMemo(
    () => DIRECTORY_TABS.filter((t) => permMap[t.id]),
    [hasCountry, hasState, hasZone, hasSubcentre, hasBranch, hasDistrict, hasPostal]
  );

  const tabIdFromUrl = urlParams.tab as TabId;
  const currentTabId: TabId =
    availableTabs.find((t) => t.id === tabIdFromUrl)?.id ?? availableTabs[0]?.id ?? 'countries';

  const currentTabMeta = DIRECTORY_TABS.find((t) => t.id === currentTabId);

  useEffect(() => {
    if (availableTabs.length === 0) return;
    const allowed = availableTabs.some((t) => t.id === tabIdFromUrl);
    if (!allowed) {
      const first = availableTabs[0];
      const pruned = pruneParamsForTab(first.id, urlParams);
      navigate(
        { pathname: ROUTES.DIRECTORY, search: buildDirectorySearch(pruned) },
        { replace: true }
      );
    }
  }, [availableTabs, tabIdFromUrl, navigate, urlParams]);

  useEffect(() => {
    if (isAuthenticated && user) {
      // individual tabs load their own data
    }
  }, [isAuthenticated, user]);

  const anyPermission = [
    COUNTRY_PERMISSIONS.READ,
    STATE_PERMISSIONS.READ,
    ZONE_PERMISSIONS.READ,
    SUBCENTRE_PERMISSIONS.READ,
    BRANCH_PERMISSIONS.READ,
    DISTRICT_PERMISSIONS.READ,
    POSTALCODE_PERMISSIONS.READ,
  ];

  return (
    <PermissionGuard anyPermission={anyPermission} redirectToAccessDenied>
      <div className="container mx-auto py-6 px-4">
        <PageHeader
          className="mb-6"
          title={currentTabMeta?.label ?? 'Directory'}
          subtitle="Manage countries, states, zones, sub-centres, branches, districts and postal codes. Click a country or state name to drill down."
        />

        {currentTabId === 'countries' && hasCountry && (
          <PermissionGuard permission={COUNTRY_PERMISSIONS.READ}>
            <CountriesTab />
          </PermissionGuard>
        )}
        {currentTabId === 'states' && hasState && (
          <PermissionGuard permission={STATE_PERMISSIONS.READ}>
            <StatesTab />
          </PermissionGuard>
        )}
        {currentTabId === 'zones' && hasZone && (
          <PermissionGuard permission={ZONE_PERMISSIONS.READ}>
            <ZonesTab />
          </PermissionGuard>
        )}
        {currentTabId === 'subcentres' && hasSubcentre && (
          <PermissionGuard permission={SUBCENTRE_PERMISSIONS.READ}>
            <SubCentresTab />
          </PermissionGuard>
        )}
        {currentTabId === 'branches' && hasBranch && (
          <PermissionGuard permission={BRANCH_PERMISSIONS.READ}>
            <BranchesTab />
          </PermissionGuard>
        )}
        {currentTabId === 'districts' && hasDistrict && (
          <PermissionGuard permission={DISTRICT_PERMISSIONS.READ}>
            <DistrictsTab />
          </PermissionGuard>
        )}
        {currentTabId === 'postalcodes' && hasPostal && (
          <PermissionGuard permission={POSTALCODE_PERMISSIONS.READ}>
            <PostalCodesTab />
          </PermissionGuard>
        )}
      </div>
    </PermissionGuard>
  );
};
