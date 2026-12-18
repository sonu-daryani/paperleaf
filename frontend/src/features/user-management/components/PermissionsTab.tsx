import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Button } from '../../../components/atoms/Button';
import { DataTable, type Column } from '../../../components/molecules/DataTable';
import { TableRowActions } from '../../../components/molecules/TableRowActions';
import { Alert } from '../../../components/molecules/Alert';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { PERMISSION_PERMISSIONS } from '../../../utils/permissions';
import { permissionsApi } from '../../../services/permissionsApi';
import type { Permission } from '../../../services/usersApi';
import { CreatePermissionModal, EditPermissionModal } from './PermissionForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import type { RootState } from '../../../app/store';

export const PermissionsTab = () => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState<Permission | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    loadPermissions();
  }, [isAuthenticated, user, page, pageSize]);

  const loadPermissions = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await permissionsApi.getPermissionsPaginated(page, pageSize);
      setPermissions(res.items ?? []);
      setTotal(res.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load permissions');
      setPermissions([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedPermission) return;
    try {
      await permissionsApi.deletePermission(selectedPermission.id);
      setShowDeleteModal(false);
      setSelectedPermission(null);
      await loadPermissions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete permission');
    }
  };

  const columns: Column<Permission>[] = [
    {
      key: 'name',
      label: 'Name',
    },
    {
      key: 'description',
      label: 'Description',
      render: (perm) => perm.description || <span className="text-gray-400">-</span>,
    },
    {
      key: 'resource',
      label: 'Resource',
      render: (perm) => perm.resource || <span className="text-gray-400">-</span>,
    },
    {
      key: 'action',
      label: 'Action',
      render: (perm) => perm.action || <span className="text-gray-400">-</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (perm) => (
        <TableRowActions
          iconSize="sm"
          editColor="warning"
          editPermission={PERMISSION_PERMISSIONS.UPDATE}
          deletePermission={PERMISSION_PERMISSIONS.DELETE}
          onEdit={() => {
            setSelectedPermission(perm);
            setShowEditModal(true);
          }}
          onDelete={() => {
            setSelectedPermission(perm);
            setShowDeleteModal(true);
          }}
        />
      ),
    },
  ];

  return (
    <div>
      {error && <Alert message={error} className="mb-4" />}

      <div className="flex justify-end items-center mb-4">
        <PermissionGuard permission={PERMISSION_PERMISSIONS.CREATE}>
          <Button 
            color="primary" 
            variant="contained"
            size="medium"
            onClick={() => setShowCreateModal(true)}
          >
            <i className="ti ti-plus"></i>
            <span>Create Permission</span>
          </Button>
        </PermissionGuard>
      </div>

      <DataTable
          data={permissions}
          columns={columns}
          isLoading={loading}
          emptyMessage="No permissions found"
          keyExtractor={(perm) => perm.id}
          pagination={{
            currentPage: page,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
            totalItems: total,
            pageSize,
            onPageChange: setPage,
            onPageSizeChange: (newSize) => {
              setPageSize(newSize);
              setPage(1);
            },
            pageSizeOptions: PAGE_SIZE_OPTIONS,
          }}
        />

      <CreatePermissionModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          loadPermissions();
        }}
      />

      {selectedPermission && (
        <>
          <EditPermissionModal
            isOpen={showEditModal}
            onClose={() => {
              setShowEditModal(false);
              setSelectedPermission(null);
            }}
            onSuccess={() => {
              setShowEditModal(false);
              setSelectedPermission(null);
              loadPermissions();
            }}
            permission={selectedPermission}
          />
        </>
      )}

      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedPermission(null);
        }}
        title="Delete Permission"
        footer={
          <ModalFooterButtons
            onCancel={() => {
              setShowDeleteModal(false);
              setSelectedPermission(null);
            }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
            isLoading={false}
          />
        }
      >
        <p>Are you sure you want to delete permission <strong>{selectedPermission?.name}</strong>?</p>
        <p className="text-sm text-gray-500 mt-2">This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
