import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/atoms/Button';
import { FormControlInput } from '../../../components/atoms/FormControlInput';
import { DataTable, type Column } from '../../../components/molecules/DataTable';
import { TableRowActions } from '../../../components/molecules/TableRowActions';
import { Alert } from '../../../components/molecules/Alert';
import { Chip } from '../../../components/atoms/Chip';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { STATE_PERMISSIONS } from '../../../utils/permissions';
import {
  getStates,
  deleteState,
  getCountries,
  type State,
  type Country,
} from '../../../services/locationsApi';
import { CreateStateModal, EditStateModal } from './LocationForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { useApiErrorHandler } from '../../../hooks/useApiErrorHandler';
import type { RootState } from '../../../app/store';
import { directoryUrl } from '../../../utils/directoryNavigation';
import { DirectoryBreadcrumb } from '../../directory/components/DirectoryBreadcrumb';
import { useDebouncedSearch, useResetPageOnDebouncedSearch } from '../../../hooks/useDebouncedSearch';

export const StatesTab = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { handleError } = useApiErrorHandler();
  const [states, setStates] = useState<State[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedState, setSelectedState] = useState<State | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const { searchInput, debouncedSearch, setSearchInput, clearSearch } = useDebouncedSearch();
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useResetPageOnDebouncedSearch(debouncedSearch, setPage);

  /** URL is source of truth so first fetch matches filters (no unfiltered-then-filtered flicker). */
  const filterCountryId = searchParams.get('countryId') ?? '';

  const loadData = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    try {
      setLoading(true);
      setError(null);
      const [statesData, countriesData] = await Promise.all([
        getStates(
          page,
          pageSize,
          filterCountryId !== '' ? filterCountryId : undefined,
          debouncedSearch.trim() || undefined
        ),
        countries.length === 0 ? getCountries(1, 500) : Promise.resolve(countries),
      ]);
      const stateRes = Array.isArray(statesData)
        ? { items: statesData, total: statesData.length }
        : (statesData as { items?: State[]; total?: number });
      setStates(stateRes.items ?? []);
      setTotal(stateRes.total ?? 0);
      if (countries.length === 0) {
        setCountries(
          Array.isArray(countriesData) ? countriesData : (countriesData as { items?: Country[] })?.items ?? []
        );
      }
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) setError(errorMessage || 'Failed to load data');
      setStates([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, page, pageSize, filterCountryId, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFilterCountryChange = (val: string | '') => {
    setPage(1);
    navigate(directoryUrl({ tab: 'states', ...(val !== '' ? { countryId: val } : {}) }), { replace: true });
  };

  const handleDelete = async () => {
    if (!selectedState) return;
    try {
      await deleteState(selectedState.id);
      setShowDeleteModal(false);
      setSelectedState(null);
      await loadData();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) setError(errorMessage || 'Failed to delete state');
    }
  };

  const getCountryName = (countryPublicId: string) => {
    const country = countries.find((c) => c.id === countryPublicId);
    return country?.name || `Country ${countryPublicId}`;
  };

  const clearFilters = () => {
    clearSearch();
    setPage(1);
    navigate(directoryUrl({ tab: 'states' }), { replace: true });
  };
  const hasFilters = filterCountryId !== '' || searchInput.trim() !== '';

  const columns: Column<State>[] = [
    {
      key: 'name',
      label: 'Name',
      render: (state) => (
        <button
          type="button"
          className="text-blue-600 hover:text-blue-800 hover:underline text-left font-medium bg-transparent border-0 p-0 cursor-pointer"
            onClick={() =>
            navigate(
              directoryUrl({
                tab: 'zones',
                ...(state.country?.id ? { countryId: state.country.id } : {}),
                stateId: state.id,
              })
            )
          }
        >
          {state.name}
        </button>
      ),
    },
    { key: 'countryId', label: 'Country', render: (state) => state.country?.name ?? '—' },
    {
      key: 'status',
      label: 'Status',
      render: (state) => (
        <Chip size="small" color={state.status === 'active' ? 'success' : 'default'} variant="filled" label={state.status} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (state) => (
        <TableRowActions
          editPermission={STATE_PERMISSIONS.WRITE}
          deletePermission={STATE_PERMISSIONS.DELETE}
          onEdit={() => {
            setSelectedState(state);
            setShowEditModal(true);
          }}
          onDelete={() => {
            setSelectedState(state);
            setShowDeleteModal(true);
          }}
        />
      ),
    },
  ];

  const countryNameForCrumb =
    filterCountryId !== '' ? getCountryName(filterCountryId) : null;

  return (
    <div>
      {countryNameForCrumb && (
        <DirectoryBreadcrumb
          segments={[
            { label: `Country (${countryNameForCrumb})`, to: directoryUrl({ tab: 'countries' }) },
          ]}
        />
      )}
      <div className="flex justify-end items-center mb-3">
        <PermissionGuard permission={STATE_PERMISSIONS.WRITE}>
          <Button color="primary" onClick={() => setShowCreateModal(true)}>
            <i className="ti ti-plus mr-2" />
            Create State
          </Button>
        </PermissionGuard>
      </div>

      {/* Filter bar */}
      <div className="pl-filter-bar">
        <div>
          <label className="form-label small mb-1 d-block">Country</label>
          <select
            className="form-select pl-input pl-select"
            style={{ minWidth: 160 }}
            value={filterCountryId}
            onChange={(e) => handleFilterCountryChange(e.target.value || '')}
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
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
          <div className="mt-auto">
            <Button size="small" variant="outline-secondary" onClick={clearFilters}>Clear</Button>
          </div>
        )}
      </div>

      {error && <Alert message={error} className="mb-4" />}

      <DataTable
        data={states}
        columns={columns}
        isLoading={loading}
        emptyMessage="No states found"
        keyExtractor={(state) => state.id.toString()}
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

      <CreateStateModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSuccess={() => { setShowCreateModal(false); loadData(); }} countries={countries} />
      <EditStateModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedState(null); }} onSuccess={() => { setShowEditModal(false); setSelectedState(null); loadData(); }} state={selectedState} countries={countries} />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedState(null); }}
        title="Delete State"
        footer={
          <ModalFooterButtons
            onCancel={() => { setShowDeleteModal(false); setSelectedState(null); }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>Are you sure you want to delete <strong>{selectedState?.name}</strong>? This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
