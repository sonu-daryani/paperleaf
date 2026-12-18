import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Button } from '../../../components/atoms/Button';
import { FormControlInput } from '../../../components/atoms/FormControlInput';
import { DataTable, type Column } from '../../../components/molecules/DataTable';
import { TableRowActions } from '../../../components/molecules/TableRowActions';
import { Alert } from '../../../components/molecules/Alert';
import { Chip } from '../../../components/atoms/Chip';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { DISTRICT_PERMISSIONS } from '../../../utils/permissions';
import { getDistricts, deleteDistrict, getStates, type District, type State } from '../../../services/locationsApi';
import { CreateDistrictModal, EditDistrictModal } from './LocationForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { useApiErrorHandler } from '../../../hooks/useApiErrorHandler';
import type { RootState } from '../../../app/store';
import { useDebouncedSearch, useResetPageOnDebouncedSearch } from '../../../hooks/useDebouncedSearch';

export const DistrictsTab = () => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { handleError } = useApiErrorHandler();
  const [districts, setDistricts] = useState<District[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [filterStateId, setFilterStateId] = useState<string | ''>('');
  const { searchInput, debouncedSearch, setSearchInput, clearSearch } = useDebouncedSearch();
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useResetPageOnDebouncedSearch(debouncedSearch, setPage);

  const loadData = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    try {
      setLoading(true);
      setError(null);
      const [districtsData, statesData] = await Promise.all([
        getDistricts(
          page,
          pageSize,
          filterStateId !== '' ? filterStateId : undefined,
          debouncedSearch.trim() || undefined
        ),
        states.length === 0 ? getStates(1, 500) : Promise.resolve(states),
      ]);
      const distRes = Array.isArray(districtsData)
        ? { items: districtsData, total: districtsData.length }
        : (districtsData as { items?: District[]; total?: number });
      setDistricts(distRes.items ?? []);
      setTotal(distRes.total ?? 0);
      if (states.length === 0) {
        setStates(Array.isArray(statesData) ? statesData : (statesData as { items?: State[] })?.items ?? []);
      }
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) setError(errorMessage || 'Failed to load data');
      setDistricts([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, page, pageSize, filterStateId, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!selectedDistrict) return;
    try {
      await deleteDistrict(selectedDistrict.id);
      setShowDeleteModal(false);
      setSelectedDistrict(null);
      await loadData();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) setError(errorMessage || 'Failed to delete district');
    }
  };

  const getStateName = (district: District) =>
    district.state?.name ?? states.find((s) => s.id === district.state?.id)?.name ?? `State ${district.state_id}`;

  const clearFilters = () => {
    setFilterStateId('');
    clearSearch();
    setPage(1);
  };
  const hasFilters = filterStateId !== '' || searchInput.trim() !== '';

  const columns: Column<District>[] = [
    { key: 'name', label: 'Name' },
    { key: 'stateId', label: 'State', render: (district) => getStateName(district) },
    {
      key: 'status',
      label: 'Status',
      render: (district) => (
        <Chip size="small" color={district.status === 'active' ? 'success' : 'default'} variant="filled" label={district.status} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (district) => (
        <TableRowActions
          editPermission={DISTRICT_PERMISSIONS.WRITE}
          deletePermission={DISTRICT_PERMISSIONS.DELETE}
          onEdit={() => {
            setSelectedDistrict(district);
            setShowEditModal(true);
          }}
          onDelete={() => {
            setSelectedDistrict(district);
            setShowDeleteModal(true);
          }}
        />
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-end items-center mb-3">
        <PermissionGuard permission={DISTRICT_PERMISSIONS.WRITE}>
          <Button color="primary" onClick={() => setShowCreateModal(true)}>
            <i className="ti ti-plus mr-2" />
            Create District
          </Button>
        </PermissionGuard>
      </div>

      {/* Filter bar */}
      <div className="pl-filter-bar">
        <div>
          <label className="form-label small mb-1 d-block">State</label>
          <select
            className="form-select pl-input pl-select"
            style={{ minWidth: 160 }}
            value={filterStateId}
            onChange={(e) => { setFilterStateId(e.target.value || ''); setPage(1); }}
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
        data={districts}
        columns={columns}
        isLoading={loading}
        emptyMessage="No districts found"
        keyExtractor={(district) => district.id.toString()}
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

      <CreateDistrictModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSuccess={() => { setShowCreateModal(false); loadData(); }} states={states} />
      <EditDistrictModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedDistrict(null); }} onSuccess={() => { setShowEditModal(false); setSelectedDistrict(null); loadData(); }} district={selectedDistrict} states={states} />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedDistrict(null); }}
        title="Delete District"
        footer={
          <ModalFooterButtons
            onCancel={() => { setShowDeleteModal(false); setSelectedDistrict(null); }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>Are you sure you want to delete <strong>{selectedDistrict?.name}</strong>? This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
