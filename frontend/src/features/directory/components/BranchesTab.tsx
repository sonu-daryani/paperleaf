import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/atoms/Button';
import { FormControlInput } from '../../../components/atoms/FormControlInput';
import { DataTable } from '../../../components/molecules/DataTable';
import { Alert } from '../../../components/molecules/Alert';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { BRANCH_PERMISSIONS } from '../../../utils/permissions';
import {
  getBranches,
  deleteBranch,
  getSubCentres,
  getZones,
  type Branch,
  type SubCentre,
  type Zone,
} from '../../../services/directoryApi';
import { getStates, getCountries, type State, type Country } from '../../../services/locationsApi';
import { CreateBranchModal, EditBranchModal } from './DirectoryForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import type { RootState } from '../../../app/store';
import { directoryUrl } from '../../../utils/directoryNavigation';
import { DirectoryBreadcrumb } from './DirectoryBreadcrumb';
import { branchDirectoryColumns } from './directoryTableColumns';
import { useDebouncedSearch, useResetPageOnDebouncedSearch } from '../../../hooks/useDebouncedSearch';

export const BranchesTab = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [subCentres, setSubCentres] = useState<SubCentre[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const { searchInput, debouncedSearch, setSearchInput, clearSearch } = useDebouncedSearch();
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useResetPageOnDebouncedSearch(debouncedSearch, setPage);

  /** URL is source of truth so first fetch matches filters (no unfiltered-then-filtered flicker). */
  const filterSubCentreId = searchParams.get('subCentreId') ?? '';

  const loadData = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    try {
      setLoading(true);
      setError(null);
      const [branchesData, subCentresData, zonesData, statesData, countriesData] = await Promise.all([
        getBranches(
          page,
          pageSize,
          filterSubCentreId !== '' ? filterSubCentreId : undefined,
          debouncedSearch.trim() || undefined
        ),
        subCentres.length === 0 ? getSubCentres(1, 500) : Promise.resolve(subCentres),
        zones.length === 0 ? getZones(1, 500) : Promise.resolve(zones),
        states.length === 0 ? getStates(1, 500) : Promise.resolve(states),
        countries.length === 0 ? getCountries(1, 500) : Promise.resolve(countries),
      ]);
      const branchRes = Array.isArray(branchesData)
        ? { items: branchesData, total: branchesData.length }
        : (branchesData as { items?: Branch[]; total?: number });
      setBranches(branchRes.items ?? []);
      setTotal(branchRes.total ?? 0);
      if (subCentres.length === 0) {
        setSubCentres(Array.isArray(subCentresData) ? subCentresData : (subCentresData as { items?: SubCentre[] })?.items ?? []);
      }
      if (zones.length === 0) {
        setZones(Array.isArray(zonesData) ? zonesData : (zonesData as { items?: Zone[] })?.items ?? []);
      }
      if (states.length === 0) {
        setStates(Array.isArray(statesData) ? statesData : (statesData as { items?: State[] })?.items ?? []);
      }
      if (countries.length === 0) {
        setCountries(
          Array.isArray(countriesData) ? countriesData : (countriesData as { items?: Country[] })?.items ?? []
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
      setBranches([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isAuthenticated,
    user,
    page,
    pageSize,
    filterSubCentreId,
    debouncedSearch,
    subCentres.length,
    zones.length,
    states.length,
    countries.length,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!selectedBranch) return;
    try {
      await deleteBranch(selectedBranch.id);
      setShowDeleteModal(false);
      setSelectedBranch(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete branch');
    }
  };

  const getSubCentreName = (branch: Branch) => branch.sub_centre?.name ?? `Sub-Centre ${branch.sub_centre_id}`;

  const getZoneName = (zonePublicId: string) => {
    const z = zones.find((x) => x.id === zonePublicId);
    return z?.name || `Zone ${zonePublicId}`;
  };

  const getStateName = (statePublicId: string) => {
    const s = states.find((x) => x.id === statePublicId);
    return s?.name || `State ${statePublicId}`;
  };

  const getCountryName = (countryPublicId: string) => {
    const c = countries.find((x) => x.id === countryPublicId);
    return c?.name || `Country ${countryPublicId}`;
  };

  const urlCountryId = searchParams.get('countryId') ?? undefined;
  const urlStateId = searchParams.get('stateId') ?? undefined;
  const urlZoneId = searchParams.get('zoneId') ?? undefined;

  const pushSubCentreUrl = (val: string | '') => {
    setPage(1);
    if (val === '') {
      navigate(directoryUrl({ tab: 'branches' }), { replace: true });
      return;
    }
    const sc = subCentres.find((s) => s.id === val);
    const z = sc?.zone;
    const st = z?.state;
    navigate(
      directoryUrl({
        tab: 'branches',
        ...(st?.country?.id ? { countryId: st.country.id } : {}),
        ...(st ? { stateId: st.id } : {}),
        ...(z ? { zoneId: z.id } : {}),
        subCentreId: val,
      }),
      { replace: true }
    );
  };

  const clearFilters = () => {
    clearSearch();
    setPage(1);
    navigate(directoryUrl({ tab: 'branches' }), { replace: true });
  };
  const hasFilters = filterSubCentreId !== '' || searchInput.trim() !== '';

  const columns = branchDirectoryColumns(
    {
      onEdit: (branch) => {
        setSelectedBranch(branch);
        setShowEditModal(true);
      },
      onDelete: (branch) => {
        setSelectedBranch(branch);
        setShowDeleteModal(true);
      },
    },
    getSubCentreName
  );

  const selectedSub =
    filterSubCentreId !== '' ? subCentres.find((s) => s.id === filterSubCentreId) : undefined;
  const selectedZ = selectedSub?.zone;
  const selectedSt = selectedZ?.state;
  const crumbCountryId = urlCountryId ?? selectedSt?.country?.id;
  const crumbStateId = urlStateId ?? selectedSt?.id;
  const crumbZoneId = urlZoneId ?? selectedZ?.id;
  const showBreadcrumb =
    (crumbCountryId != null && crumbCountryId !== '') ||
    (crumbStateId != null && crumbStateId !== '') ||
    (crumbZoneId != null && crumbZoneId !== '') ||
    (filterSubCentreId !== '' && selectedSub != null);

  return (
    <div>
      {showBreadcrumb && (
        <DirectoryBreadcrumb
          segments={[
            ...(crumbCountryId
              ? [{ label: `Country (${getCountryName(crumbCountryId)})`, to: directoryUrl({ tab: 'countries' }) }]
              : []),
            ...(crumbStateId
              ? [
                  {
                    label: `State (${getStateName(crumbStateId)})`,
                    to: directoryUrl({
                      tab: 'states',
                      ...(crumbCountryId ? { countryId: crumbCountryId } : {}),
                    }),
                  },
                ]
              : []),
            ...(crumbZoneId
              ? [
                  {
                    label: `Zone (${getZoneName(crumbZoneId)})`,
                    to: directoryUrl({
                      tab: 'zones',
                      ...(crumbCountryId && crumbStateId
                        ? { countryId: crumbCountryId, stateId: crumbStateId }
                        : {}),
                    }),
                  },
                ]
              : []),
            ...(filterSubCentreId !== '' && selectedSub
              ? [
                  {
                    label: `Sub-Centre (${selectedSub.name})`,
                    to: directoryUrl({
                      tab: 'subcentres',
                      ...(crumbCountryId && crumbStateId && crumbZoneId
                        ? {
                            countryId: crumbCountryId,
                            stateId: crumbStateId,
                            zoneId: crumbZoneId,
                          }
                        : {}),
                    }),
                  },
                ]
              : []),
          ]}
        />
      )}
      <div className="flex justify-end items-center mb-3">
        <PermissionGuard permission={BRANCH_PERMISSIONS.WRITE}>
          <Button color="primary" onClick={() => setShowCreateModal(true)}>
            <i className="ti ti-plus mr-2" />
            Create Branch
          </Button>
        </PermissionGuard>
      </div>

      {/* Filter bar */}
      <div className="pl-filter-bar">
        <div className="pl-filter-field">
          <label className="form-label">Sub-Centre</label>
          <select
            className="form-select pl-input pl-select"
            style={{ minWidth: 180 }}
            value={filterSubCentreId}
            onChange={(e) => {
              const v = e.target.value || '';
              pushSubCentreUrl(v);
            }}
          >
            <option value="">All Sub-Centres</option>
            {subCentres.map((sc) => (
              <option key={sc.id} value={sc.id}>{sc.name}</option>
            ))}
          </select>
        </div>
        <div className="pl-filter-field">
          <label className="form-label">Search</label>
          <FormControlInput
            type="text"
            placeholder="Search by name or code…"
            style={{ minWidth: 200 }}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        {hasFilters && (
          <div>
            <Button size="small" variant="outline-secondary" onClick={clearFilters}>Clear</Button>
          </div>
        )}
      </div>

      {error && <Alert message={error} className="mb-4" />}

      <DataTable
        data={branches}
        columns={columns}
        pinActionsLeft
        minTableWidth={1600}
        isLoading={loading}
        emptyMessage="No branches found"
        keyExtractor={(branch) => branch.id.toString()}
        pagination={{
          currentPage: page,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
          totalItems: total,
          pageSize,
          onPageChange: setPage,
          onPageSizeChange: (newSize) => { setPageSize(newSize); setPage(1); },
          pageSizeOptions: PAGE_SIZE_OPTIONS,
        }}
      />

      <CreateBranchModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSuccess={() => { setShowCreateModal(false); loadData(); }} subCentres={subCentres} />
      <EditBranchModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedBranch(null); }} onSuccess={() => { setShowEditModal(false); setSelectedBranch(null); loadData(); }} branch={selectedBranch} subCentres={subCentres} />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedBranch(null); }}
        title="Delete Branch"
        footer={
          <ModalFooterButtons
            onCancel={() => { setShowDeleteModal(false); setSelectedBranch(null); }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>Are you sure you want to delete <strong>{selectedBranch?.name}</strong>? This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
