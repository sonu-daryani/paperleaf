import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/atoms/Button';
import { FormControlInput } from '../../../components/atoms/FormControlInput';
import { DataTable } from '../../../components/molecules/DataTable';
import { Alert } from '../../../components/molecules/Alert';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { ZONE_PERMISSIONS } from '../../../utils/permissions';
import { getZones, deleteZone, type Zone } from '../../../services/directoryApi';
import { getStates, getCountries, type State, type Country } from '../../../services/locationsApi';
import { CreateZoneModal, EditZoneModal } from './DirectoryForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import type { RootState } from '../../../app/store';
import { directoryUrl } from '../../../utils/directoryNavigation';
import { DirectoryBreadcrumb } from './DirectoryBreadcrumb';
import { zoneDirectoryColumns } from './directoryTableColumns';
import { useDebouncedSearch, useResetPageOnDebouncedSearch } from '../../../hooks/useDebouncedSearch';

export const ZonesTab = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [zones, setZones] = useState<Zone[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const { searchInput, debouncedSearch, setSearchInput, clearSearch } = useDebouncedSearch();
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useResetPageOnDebouncedSearch(debouncedSearch, setPage);

  /** URL is source of truth so first fetch matches filters (no unfiltered-then-filtered flicker). */
  const filterCountryId = searchParams.get('countryId') ?? '';
  const filterStateId = searchParams.get('stateId') ?? '';

  const loadData = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    try {
      setLoading(true);
      setError(null);
      const [zonesData, statesData, countriesData] = await Promise.all([
        getZones(page, pageSize, filterStateId !== '' ? filterStateId : undefined, debouncedSearch.trim() || undefined),
        getStates(1, 500, filterCountryId !== '' ? filterCountryId : undefined),
        countries.length === 0 ? getCountries(1, 500) : Promise.resolve(countries),
      ]);
      const zoneRes = Array.isArray(zonesData)
        ? { items: zonesData, total: zonesData.length }
        : (zonesData as { items?: Zone[]; total?: number });
      setZones(zoneRes.items ?? []);
      setTotal(zoneRes.total ?? 0);
      setStates(Array.isArray(statesData) ? statesData : (statesData as { items?: State[] })?.items ?? []);
      if (countries.length === 0) {
        setCountries(Array.isArray(countriesData) ? countriesData : (countriesData as { items?: Country[] })?.items ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
      setZones([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, page, pageSize, filterCountryId, filterStateId, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCountryChange = (val: string | '') => {
    setPage(1);
    navigate(
      directoryUrl({
        tab: 'zones',
        ...(val !== '' ? { countryId: val } : {}),
      }),
      { replace: true }
    );
  };

  const handleStateChange = (val: string | '') => {
    setPage(1);
    const countryFromUrl = searchParams.get('countryId') ?? '';
    navigate(
      directoryUrl({
        tab: 'zones',
        ...(countryFromUrl !== '' ? { countryId: countryFromUrl } : {}),
        ...(val !== '' ? { stateId: val } : {}),
      }),
      { replace: true }
    );
  };

  const clearFilters = () => {
    clearSearch();
    setPage(1);
    navigate(directoryUrl({ tab: 'zones' }), { replace: true });
  };
  const hasFilters = filterCountryId !== '' || filterStateId !== '' || searchInput.trim() !== '';

  const handleDelete = async () => {
    if (!selectedZone) return;
    try {
      await deleteZone(selectedZone.id);
      setShowDeleteModal(false);
      setSelectedZone(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete zone');
    }
  };

  const getCountryName = (countryPublicId: string) => {
    const c = countries.find((x) => x.id === countryPublicId);
    return c?.name || `Country ${countryPublicId}`;
  };

  const columns = zoneDirectoryColumns(
    {
      onEdit: (zone) => {
        setSelectedZone(zone);
        setShowEditModal(true);
      },
      onDelete: (zone) => {
        setSelectedZone(zone);
        setShowDeleteModal(true);
      },
    },
    (zone) => {
      const st = zone.state;
      return (
        <button
          type="button"
          className="text-blue-600 hover:text-blue-800 hover:underline text-left font-medium bg-transparent border-0 p-0 cursor-pointer truncate max-w-[160px] block"
          title={zone.name}
          onClick={() =>
            navigate(
              directoryUrl({
                tab: 'subcentres',
                ...(st?.country?.id ? { countryId: st.country.id } : {}),
                ...(st ? { stateId: st.id } : {}),
                zoneId: zone.id,
              })
            )
          }
        >
          {zone.name}
        </button>
      );
    }
  );

  const showBreadcrumb = filterStateId !== '' || filterCountryId !== '';
  const stateRow = filterStateId !== '' ? states.find((s) => s.id === filterStateId) : undefined;

  return (
    <div>
      {showBreadcrumb && (
        <DirectoryBreadcrumb
          segments={[
            ...(filterCountryId !== ''
              ? [
                  {
                    label: `Country (${getCountryName(filterCountryId)})`,
                    to: directoryUrl({ tab: 'countries' }),
                  },
                ]
              : []),
            ...(filterStateId !== '' && stateRow
              ? [
                  {
                    label: `State (${stateRow.name})`,
                    to: directoryUrl({
                      tab: 'states',
                      ...(stateRow.country?.id ? { countryId: stateRow.country.id } : {}),
                    }),
                  },
                ]
              : []),
          ]}
        />
      )}
      <div className="flex justify-end items-center mb-3">
        <PermissionGuard permission={ZONE_PERMISSIONS.WRITE}>
          <Button color="primary" onClick={() => setShowCreateModal(true)}>
            <i className="ti ti-plus mr-2" />
            Create Zone
          </Button>
        </PermissionGuard>
      </div>

      {/* Filter bar */}
      <div className="pl-filter-bar">
        <div>
          <label className="form-label small mb-1 d-block">Country</label>
          <select
            className="form-select pl-input pl-select"
            style={{ minWidth: 150 }}
            value={filterCountryId}
            onChange={(e) => handleCountryChange(e.target.value || '')}
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label small mb-1 d-block">State</label>
          <select
            className="form-select pl-input pl-select"
            style={{ minWidth: 150 }}
            value={filterStateId}
            onChange={(e) => handleStateChange(e.target.value || '')}
          >
            <option value="">All States</option>
            {states.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label small mb-1 d-block">Search</label>
          <FormControlInput
            type="text"
            placeholder="Search by name…"
            style={{ minWidth: 180 }}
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
        data={zones}
        columns={columns}
        pinActionsLeft
        minTableWidth={1200}
        isLoading={loading}
        emptyMessage="No zones found"
        keyExtractor={(zone) => zone.id.toString()}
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

      <CreateZoneModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSuccess={() => { setShowCreateModal(false); loadData(); }} states={states} />
      <EditZoneModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedZone(null); }} onSuccess={() => { setShowEditModal(false); setSelectedZone(null); loadData(); }} zone={selectedZone} states={states} />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedZone(null); }}
        title="Delete Zone"
        footer={
          <ModalFooterButtons
            onCancel={() => { setShowDeleteModal(false); setSelectedZone(null); }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>Are you sure you want to delete <strong>{selectedZone?.name}</strong>? This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
