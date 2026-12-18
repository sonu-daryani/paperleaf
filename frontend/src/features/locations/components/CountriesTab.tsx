import { useState, useEffect } from 'react';
import { useDebouncedSearch, useResetPageOnDebouncedSearch } from '../../../hooks/useDebouncedSearch';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/atoms/Button';
import { FormControlInput } from '../../../components/atoms/FormControlInput';
import { DataTable, type Column } from '../../../components/molecules/DataTable';
import { TableRowActions } from '../../../components/molecules/TableRowActions';
import { Alert } from '../../../components/molecules/Alert';
import { Chip } from '../../../components/atoms/Chip';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { COUNTRY_PERMISSIONS } from '../../../utils/permissions';
import {
  deleteCountry,
  type Country,
} from '../../../services/locationsApi';
import { fetchCountries } from '../locationsSlice';
import { CreateCountryModal, EditCountryModal } from './LocationForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { useApiErrorHandler } from '../../../hooks/useApiErrorHandler';
import type { RootState } from '../../../app/store';
import type { AppDispatch } from '../../../app/store';
import { directoryUrl } from '../../../utils/directoryNavigation';

export const CountriesTab = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { data: countries, loading, error, pagination } = useSelector((state: RootState) => state.locations.countries);
  const { handleError } = useApiErrorHandler();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const { searchInput, debouncedSearch, setSearchInput, clearSearch } = useDebouncedSearch();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      dispatch(
        fetchCountries({
          page: currentPage,
          limit: pageSize,
          search: debouncedSearch.trim() || undefined,
        })
      );
    }
  }, [isAuthenticated, user, currentPage, pageSize, debouncedSearch, dispatch]);

  useResetPageOnDebouncedSearch(debouncedSearch, setCurrentPage);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    dispatch(
      fetchCountries({
        page,
        limit: pageSize,
        search: debouncedSearch.trim() || undefined,
      })
    );
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
    dispatch(
      fetchCountries({
        page: 1,
        limit: newPageSize,
        search: debouncedSearch.trim() || undefined,
      })
    );
  };

  const handleDelete = async () => {
    if (!selectedCountry) return;
    try {
      await deleteCountry(selectedCountry.id);
      setShowDeleteModal(false);
      setSelectedCountry(null);
      // Refresh current page
      dispatch(
        fetchCountries({
          page: currentPage,
          limit: pageSize,
          search: debouncedSearch.trim() || undefined,
        })
      );
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        // Error is handled by Redux, but we can show it here too
      }
    }
  };

  const columns: Column<Country>[] = [
    {
      key: 'name',
      label: 'Name',
      render: (country) => (
        <button
          type="button"
          className="text-blue-600 hover:text-blue-800 hover:underline text-left font-medium bg-transparent border-0 p-0 cursor-pointer"
          onClick={() =>
            navigate(directoryUrl({ tab: 'states', countryId: country.id }))
          }
        >
          {country.name}
        </button>
      ),
    },
    { key: 'currency', label: 'Currency' },
    {
      key: 'status',
      label: 'Status',
      render: (country) => (
        <Chip
          size="small"
          color={country.status === 'active' ? 'success' : 'default'}
          variant="filled"
          label={country.status}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (country) => (
        <TableRowActions
          editPermission={COUNTRY_PERMISSIONS.WRITE}
          deletePermission={COUNTRY_PERMISSIONS.DELETE}
          onEdit={() => {
            setSelectedCountry(country);
            setShowEditModal(true);
          }}
          onDelete={() => {
            setSelectedCountry(country);
            setShowDeleteModal(true);
          }}
        />
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-end items-center mb-3">
        <PermissionGuard permission={COUNTRY_PERMISSIONS.WRITE}>
          <Button color="primary" onClick={() => setShowCreateModal(true)}>
            <i className="ti ti-plus mr-2" />
            Create Country
          </Button>
        </PermissionGuard>
      </div>

      {/* Filter bar */}
      <div className="pl-filter-bar">
        <div>
          <FormControlInput
            type="text"
            placeholder="Search by name…"
            style={{ minWidth: 200 }}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        {searchInput && (
          <Button size="small" variant="outline-secondary" onClick={clearSearch}>
            Clear
          </Button>
        )}
      </div>

      {error && <Alert message={error} className="mb-4" />}

      <DataTable
        data={countries ?? []}
        columns={columns}
        isLoading={loading}
        emptyMessage="No countries found"
        keyExtractor={(country) => country.id.toString()}
        pagination={
          pagination
            ? {
                currentPage: pagination.page,
                totalPages: pagination.total_pages,
                totalItems: pagination.total,
                pageSize: pagination.limit,
                onPageChange: handlePageChange,
                onPageSizeChange: handlePageSizeChange,
                pageSizeOptions: [10, 20, 50, 100],
              }
            : undefined
        }
      />

      <CreateCountryModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          dispatch(
        fetchCountries({
          page: currentPage,
          limit: pageSize,
          search: debouncedSearch.trim() || undefined,
        })
      );
        }}
      />

      <EditCountryModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedCountry(null);
        }}
        onSuccess={() => {
          setShowEditModal(false);
          setSelectedCountry(null);
          dispatch(
        fetchCountries({
          page: currentPage,
          limit: pageSize,
          search: debouncedSearch.trim() || undefined,
        })
      );
        }}
        country={selectedCountry}
      />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedCountry(null);
        }}
        title="Delete Country"
        footer={
          <ModalFooterButtons
            onCancel={() => {
              setShowDeleteModal(false);
              setSelectedCountry(null);
            }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>Are you sure you want to delete <strong>{selectedCountry?.name}</strong>? This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
