import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Button } from '../../../components/atoms/Button';
import { DataTable, type Column } from '../../../components/molecules/DataTable';
import { TableIconButton, TableRowActions } from '../../../components/molecules/TableRowActions';
import { Alert } from '../../../components/molecules/Alert';
import { Chip } from '../../../components/atoms/Chip';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { ROLE_PERMISSIONS } from '../../../utils/permissions';
import { rolesApi } from '../../../services/rolesApi';
import type { Role, Permission } from '../../../services/usersApi';
import { CreateRoleModal, EditRoleModal, AssignPermissionsModal } from './RoleForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import type { RootState } from '../../../app/store';

interface RolesTabProps {
  permissions: Permission[];
}

export const RolesTab = ({ permissions }: RolesTabProps) => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignPermissionsModal, setShowAssignPermissionsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    loadRoles();
  }, [isAuthenticated, user, page, pageSize]);

  const loadRoles = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await rolesApi.getRolesPaginated(page, pageSize, true);
      setRoles(res.items ?? []);
      setTotal(res.total ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load roles');
      setRoles([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedRole) return;
    try {
      await rolesApi.deleteRole(selectedRole.id);
      setShowDeleteModal(false);
      setSelectedRole(null);
      await loadRoles();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete role');
    }
  };

  const columns: Column<Role>[] = [
    {
      key: 'name',
      label: 'Name',
    },
    {
      key: 'description',
      label: 'Description',
      render: (role) => role.description || <span className="text-gray-400">-</span>,
    },
    {
      key: 'permissions',
      label: 'Permissions',
      render: (role) => {
        if (!role.permissions || role.permissions.length === 0) {
          return <span className="text-gray-400">No permissions</span>;
        }
        const displayCount = 3;
        const displayed = role.permissions.slice(0, displayCount);
        const remaining = role.permissions.length - displayCount;

        const colors: Array<'primary' | 'secondary' | 'success' | 'warning' | 'error'> = ['primary', 'secondary', 'success', 'warning', 'error'];
        return (
          <div className="flex flex-wrap gap-1">
            {displayed.map((perm, idx) => (
              <Chip 
                key={perm.id} 
                size="small" 
                color={colors[idx % colors.length]} 
                variant="filled"
                className="transition-all duration-300 hover:scale-110"
                style={{ animationDelay: `${idx * 100}ms` }}
                label={perm.name}
              />
            ))}
            {remaining > 0 && (
              <Chip 
                size="small" 
                variant="outlined"
                className="transition-all duration-300"
                label={`+${remaining} more`}
              />
            )}
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (role) => (
        <TableRowActions
          iconSize="sm"
          editColor="warning"
          editPermission={ROLE_PERMISSIONS.UPDATE}
          deletePermission={ROLE_PERMISSIONS.DELETE}
          onEdit={() => {
            setSelectedRole(role);
            setShowEditModal(true);
          }}
          onDelete={() => {
            setSelectedRole(role);
            setShowDeleteModal(true);
          }}
        >
          <PermissionGuard permission={ROLE_PERMISSIONS.MANAGE_PERMISSIONS}>
            <TableIconButton
              iconClass="ti ti-key"
              iconSize="sm"
              color="primary"
              onClick={() => {
                setSelectedRole(role);
                setShowAssignPermissionsModal(true);
              }}
              aria-label="Permissions"
            />
          </PermissionGuard>
        </TableRowActions>
      ),
    },
  ];

  return (
    <div>
      {error && <Alert message={error} className="mb-4" />}

      <div className="flex justify-end items-center mb-4">
        <PermissionGuard permission={ROLE_PERMISSIONS.CREATE}>
          <Button 
            color="primary" 
            variant="contained"
            size="medium"
            onClick={() => setShowCreateModal(true)}
          >
            <i className="ti ti-plus"></i>
            <span>Create Role</span>
          </Button>
        </PermissionGuard>
      </div>

      <DataTable
          data={roles}
          columns={columns}
          isLoading={loading}
          emptyMessage="No roles found"
          keyExtractor={(role) => role.id}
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

      <CreateRoleModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          loadRoles();
        }}
        permissions={permissions}
      />

      {selectedRole && (
        <>
          <EditRoleModal
            isOpen={showEditModal}
            onClose={() => {
              setShowEditModal(false);
              setSelectedRole(null);
            }}
            onSuccess={() => {
              setShowEditModal(false);
              setSelectedRole(null);
              loadRoles();
            }}
            role={selectedRole}
          />

          <AssignPermissionsModal
            isOpen={showAssignPermissionsModal}
            onClose={() => {
              setShowAssignPermissionsModal(false);
              setSelectedRole(null);
            }}
            onSuccess={() => {
              setShowAssignPermissionsModal(false);
              setSelectedRole(null);
              loadRoles();
            }}
            role={selectedRole}
            permissions={permissions}
          />
        </>
      )}

      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedRole(null);
        }}
        title="Delete Role"
        footer={
          <ModalFooterButtons
            onCancel={() => {
              setShowDeleteModal(false);
              setSelectedRole(null);
            }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
            isLoading={false}
          />
        }
      >
        <p>Are you sure you want to delete role <strong>{selectedRole?.name}</strong>?</p>
        <p className="text-sm text-gray-500 mt-2">This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
