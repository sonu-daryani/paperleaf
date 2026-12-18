import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/atoms/Button';
import { FormControlInput } from '../../../components/atoms/FormControlInput';
import { DataTable } from '../../../components/molecules/DataTable';
import { Alert } from '../../../components/molecules/Alert';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { SUBCENTRE_PERMISSIONS } from '../../../utils/permissions';
import {
  getSubCentres,
  deleteSubCentre,
  getZones,
  type SubCentre,
  type Zone,
} from '../../../services/directoryApi';
import { getStates, getCountries, type State, type Country } from '../../../services/locationsApi';
import { CreateSubCentreModal, EditSubCentreModal } from './DirectoryForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import type { RootState } from '../../../app/store';
import { directoryUrl } from '../../../utils/directoryNavigation';
import { DirectoryBreadcrumb } from './DirectoryBreadcrumb';
import { subCentreDirectoryColumns } from './directoryTableColumns';
import { useDebouncedSearch, useResetPageOnDebouncedSearch } from '../../../hooks/useDebouncedSearch';

export const SubCentresTab = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [subCentres, setSubCentres] = useState<SubCentre[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedSubCentre, setSelectedSubCentre] = useState<SubCentre | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const { searchInput, debouncedSearch, setSearchInput, clearSearch } = useDebouncedSearch();
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useResetPageOnDebouncedSearch(debouncedSearch, setPage);

  /** URL is source of truth so first fetch matches filters (no unfiltered-then-filtered flicker). */
  const filterZoneId = searchParams.get('zoneId') ?? '';

  const loadData = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    try {
      setLoading(true);
      setError(null);
      const [subCentresData, zonesData, statesData, countriesData] = await Promise.all([
        getSubCentres(
          page,
          pageSize,
          filterZoneId !== '' ? filterZoneId : undefined,
          debouncedSearch.trim() || undefined
        ),
        zones.length === 0 ? getZones(1, 500) : Promise.resolve(zones),
        states.length === 0 ? getStates(1, 500) : Promise.resolve(states),
        countries.length === 0 ? getCountries(1, 500) : Promise.resolve(countries),
      ]);
      const scRes = Array.isArray(subCentresData)
        ? { items: subCentresData, total: subCentresData.length }
        : (subCentresData as { items?: SubCentre[]; total?: number });
      setSubCentres(scRes.items ?? []);
      setTotal(scRes.total ?? 0);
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
      setSubCentres([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, page, pageSize, filterZoneId, debouncedSearch, zones.length, states.length, countries.length]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!selectedSubCentre) return;
    try {
      await deleteSubCentre(selectedSubCentre.id);
      setShowDeleteModal(false);
      setSelectedSubCentre(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete sub-centre');
    }
  };

  const getZoneName = (sc: SubCentre) => sc.zone?.name ?? `Zone ${sc.zone_id}`;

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

  const pushZoneUrl = (val: string | '') => {
    setPage(1);
    if (val === '') {
      navigate(
        directoryUrl({
          tab: 'subcentres',
          ...(urlCountryId ? { countryId: urlCountryId } : {}),
          ...(urlStateId ? { stateId: urlStateId } : {}),
        }),
        { replace: true }
      );
      return;
    }
    const z = zones.find((zone) => zone.id === val);
    const st = z?.state;
    navigate(
      directoryUrl({
        tab: 'subcentres',
        ...(st?.country?.id ? { countryId: st.country.id } : {}),
        ...(st ? { stateId: st.id } : {}),
        zoneId: val,
      }),
      { replace: true }
    );
  };

  const clearFilters = () => {
    clearSearch();
    setPage(1);
    navigate(directoryUrl({ tab: 'subcentres' }), { replace: true });
  };
  const hasFilters = filterZoneId !== '' || searchInput.trim() !== '';

  const columns = subCentreDirectoryColumns(
    {
      onEdit: (sc) => {
        setSelectedSubCentre(sc);
        setShowEditModal(true);
      },
      onDelete: (sc) => {
        setSelectedSubCentre(sc);
        setShowDeleteModal(true);
      },
    },
    (sc) => {
      const z = sc.zone;
      const st = z?.state;
      return (
        <button
          type="button"
          className="text-blue-600 hover:text-blue-800 hover:underline text-left font-medium bg-transparent border-0 p-0 cursor-pointer truncate max-w-[160px] block"
          title={sc.name}
          onClick={() =>
            navigate(
              directoryUrl({
                tab: 'branches',
                ...(st?.country?.id ? { countryId: st.country.id } : {}),
                ...(st ? { stateId: st.id } : {}),
                ...(z ? { zoneId: z.id } : {}),
                subCentreId: sc.id,
              })
            )
          }
        >
          {sc.name}
        </button>
      );
    },
    getZoneName
  );

  const selectedZone = filterZoneId !== '' ? zones.find((z) => z.id === filterZoneId) : undefined;
  const selectedState = selectedZone?.state;
  const crumbCountryId = urlCountryId ?? selectedState?.country?.id;
  const crumbStateId = urlStateId ?? selectedState?.id;
  const showBreadcrumb =
    (crumbCountryId != null && crumbCountryId !== '') ||
    (crumbStateId != null && crumbStateId !== '') ||
    (filterZoneId !== '' && selectedZone != null);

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
            ...(filterZoneId !== '' && selectedZone
              ? [
                  {
                    label: `Zone (${selectedZone.name})`,
                    to: directoryUrl({
                      tab: 'zones',
                      ...(crumbCountryId && crumbStateId
                        ? { countryId: crumbCountryId, stateId: crumbStateId }
                        : {}),
                    }),
                  },
                ]
              : []),
          ]}
        />
      )}
      <div className="flex justify-end items-center mb-3">
        <PermissionGuard permission={SUBCENTRE_PERMISSIONS.WRITE}>
          <Button color="primary" onClick={() => setShowCreateModal(true)}>
            <i className="ti ti-plus mr-2" />
            Create Sub-Centre
          </Button>
        </PermissionGuard>
      </div>

      {/* Filter bar */}
      <div className="pl-filter-bar">
        <div>
          <label className="form-label small mb-1 d-block">Zone</label>
          <select
            className="form-select pl-input pl-select"
            style={{ minWidth: 160 }}
            value={filterZoneId}
            onChange={(e) => {
              const v = e.target.value || '';
              pushZoneUrl(v);
            }}
          >
            <option value="">All Zones</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{z.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label small mb-1 d-block">Search</label>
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
        data={subCentres}
        columns={columns}
        pinActionsLeft
        minTableWidth={1300}
        isLoading={loading}
        emptyMessage="No sub-centres found"
        keyExtractor={(sc) => sc.id.toString()}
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

      <CreateSubCentreModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSuccess={() => { setShowCreateModal(false); loadData(); }} zones={zones} />
      <EditSubCentreModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedSubCentre(null); }} onSuccess={() => { setShowEditModal(false); setSelectedSubCentre(null); loadData(); }} subCentre={selectedSubCentre} zones={zones} />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedSubCentre(null); }}
        title="Delete Sub-Centre"
        footer={
          <ModalFooterButtons
            onCancel={() => { setShowDeleteModal(false); setSelectedSubCentre(null); }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>Are you sure you want to delete <strong>{selectedSubCentre?.name}</strong>? This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
