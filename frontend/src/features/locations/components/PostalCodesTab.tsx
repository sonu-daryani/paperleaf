import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Button } from '../../../components/atoms/Button';
import { FormControlInput } from '../../../components/atoms/FormControlInput';
import { DataTable, type Column } from '../../../components/molecules/DataTable';
import { TableRowActions } from '../../../components/molecules/TableRowActions';
import { Alert } from '../../../components/molecules/Alert';
import { Chip } from '../../../components/atoms/Chip';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { POSTALCODE_PERMISSIONS } from '../../../utils/permissions';
import { getPostalCodes, deletePostalCode, getDistricts, type PostalCode, type District } from '../../../services/locationsApi';
import { CreatePostalCodeModal, EditPostalCodeModal } from './LocationForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { useApiErrorHandler } from '../../../hooks/useApiErrorHandler';
import type { RootState } from '../../../app/store';
import { useDebouncedSearch, useResetPageOnDebouncedSearch } from '../../../hooks/useDebouncedSearch';

export const PostalCodesTab = () => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { handleError } = useApiErrorHandler();
  const [postalCodes, setPostalCodes] = useState<PostalCode[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPostalCode, setSelectedPostalCode] = useState<PostalCode | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [filterDistrictId, setFilterDistrictId] = useState<string | ''>('');
  const { searchInput, debouncedSearch, setSearchInput, clearSearch } = useDebouncedSearch();
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useResetPageOnDebouncedSearch(debouncedSearch, setPage);

  const loadData = useCallback(async () => {
    if (!isAuthenticated || !user) return;
    try {
      setLoading(true);
      setError(null);
      const [postalCodesData, districtsData] = await Promise.all([
        getPostalCodes(
          page,
          pageSize,
          filterDistrictId !== '' ? filterDistrictId : undefined,
          debouncedSearch.trim() || undefined
        ),
        districts.length === 0 ? getDistricts(1, 500) : Promise.resolve(districts),
      ]);
      const pcRes = Array.isArray(postalCodesData)
        ? { items: postalCodesData, total: postalCodesData.length }
        : (postalCodesData as { items?: PostalCode[]; total?: number });
      setPostalCodes(pcRes.items ?? []);
      setTotal(pcRes.total ?? 0);
      if (districts.length === 0) {
        setDistricts(Array.isArray(districtsData) ? districtsData : (districtsData as { items?: District[] })?.items ?? []);
      }
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) setError(errorMessage || 'Failed to load data');
      setPostalCodes([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, page, pageSize, filterDistrictId, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!selectedPostalCode) return;
    try {
      await deletePostalCode(selectedPostalCode.id);
      setShowDeleteModal(false);
      setSelectedPostalCode(null);
      await loadData();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) setError(errorMessage || 'Failed to delete postal code');
    }
  };

  const getDistrictName = (pc: PostalCode) =>
    pc.district?.name ?? districts.find((d) => d.id === pc.district?.id)?.name ?? `District ${pc.district_id}`;

  const clearFilters = () => {
    setFilterDistrictId('');
    clearSearch();
    setPage(1);
  };
  const hasFilters = filterDistrictId !== '' || searchInput.trim() !== '';

  const columns: Column<PostalCode>[] = [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Name', render: (pc) => pc.name || '-' },
    { key: 'districtId', label: 'District', render: (pc) => getDistrictName(pc) },
    {
      key: 'status',
      label: 'Status',
      render: (pc) => (
        <Chip size="small" color={pc.status === 'active' ? 'success' : 'default'} variant="filled" label={pc.status} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (pc) => (
        <TableRowActions
          editPermission={POSTALCODE_PERMISSIONS.WRITE}
          deletePermission={POSTALCODE_PERMISSIONS.DELETE}
          onEdit={() => {
            setSelectedPostalCode(pc);
            setShowEditModal(true);
          }}
          onDelete={() => {
            setSelectedPostalCode(pc);
            setShowDeleteModal(true);
          }}
        />
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-end items-center mb-3">
        <PermissionGuard permission={POSTALCODE_PERMISSIONS.WRITE}>
          <Button color="primary" onClick={() => setShowCreateModal(true)}>
            <i className="ti ti-plus mr-2" />
            Create Postal Code
          </Button>
        </PermissionGuard>
      </div>

      {/* Filter bar */}
      <div className="pl-filter-bar">
        <div>
          <label className="form-label small mb-1 d-block">District</label>
          <select
            className="form-select pl-input pl-select"
            style={{ minWidth: 180 }}
            value={filterDistrictId}
            onChange={(e) => { setFilterDistrictId(e.target.value || ''); setPage(1); }}
          >
            <option value="">All Districts</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="form-label small mb-1 d-block">Search</label>
          <FormControlInput
            type="text"
            placeholder="Search by code or name…"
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
        data={postalCodes}
        columns={columns}
        isLoading={loading}
        emptyMessage="No postal codes found"
        keyExtractor={(pc) => pc.id.toString()}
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

      <CreatePostalCodeModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSuccess={() => { setShowCreateModal(false); loadData(); }} districts={districts} />
      <EditPostalCodeModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedPostalCode(null); }} onSuccess={() => { setShowEditModal(false); setSelectedPostalCode(null); loadData(); }} postalCode={selectedPostalCode} districts={districts} />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedPostalCode(null); }}
        title="Delete Postal Code"
        footer={
          <ModalFooterButtons
            onCancel={() => { setShowDeleteModal(false); setSelectedPostalCode(null); }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>Are you sure you want to delete postal code <strong>{selectedPostalCode?.code}</strong>? This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
