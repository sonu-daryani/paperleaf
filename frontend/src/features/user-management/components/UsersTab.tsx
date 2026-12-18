import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Button } from '../../../components/atoms/Button';
import { DataTable, type Column } from '../../../components/molecules/DataTable';
import { TableIconButton, TableRowActions } from '../../../components/molecules/TableRowActions';
import { Alert } from '../../../components/molecules/Alert';
import { Chip } from '../../../components/atoms/Chip';
import { PermissionGuard } from '../../../components/PermissionGuard';
import { USER_PERMISSIONS } from '../../../utils/permissions';
import { usersApi, type User } from '../../../services/usersApi';
import type { Role } from '../../../services/usersApi';
import { CreateUserModal, AssignRolesModal, AssignEntityModal } from './UserForms';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import type { RootState } from '../../../app/store';

interface UsersTabProps {
  roles: Role[];
}

export const UsersTab = ({ roles }: UsersTabProps) => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAssignRolesModal, setShowAssignRolesModal] = useState(false);
  const [showAssignEntityModal, setShowAssignEntityModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE_OPTIONS = [10, 20, 25, 50, 100];

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    loadUsers();
  }, [isAuthenticated, user, page, pageSize]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await usersApi.getUsers(page, pageSize, true);
      const items = Array.isArray(data) ? data : (data as { items?: User[] })?.items ?? [];
      const totalCount = Array.isArray(data) ? data.length : (data as { total?: number })?.total ?? 0;
      setUsers(items);
      setTotal(totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
      setUsers([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedUser) return;
    try {
      await usersApi.deleteUser(selectedUser.id);
      setShowDeleteModal(false);
      setSelectedUser(null);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  const columns: Column<User>[] = [
    {
      key: 'email',
      label: 'Email',
    },
    {
      key: 'entity',
      label: 'Entity',
      minWidth: '100px',
      render: (u) => {
        const t = (u.entityType || 'hq').toLowerCase();
        const branchName = u.locationContext?.branchName?.trim();
        const subName = u.locationContext?.subcentreName?.trim();
        const nB = u.branchIds?.length ?? (u.branchId != null ? 1 : 0);
        const nS = u.subcentreIds?.length ?? (u.subcentreId != null ? 1 : 0);
        if (t === 'multi' || nB + nS > 1) {
          return (
            <span>
              Multiple
              {nB > 0 || nS > 0 ? ` (${[nB > 0 ? `${nB} branch${nB > 1 ? 'es' : ''}` : '', nS > 0 ? `${nS} subcentre${nS > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ')})` : ''}
            </span>
          );
        }
        if (t === 'branch') {
          return <span>{branchName ? `Branch (${branchName})` : 'Branch'}</span>;
        }
        if (t === 'subcentre') {
          return <span>{subName ? `Subcentre (${subName})` : 'Subcentre'}</span>;
        }
        return <span>HQ</span>;
      },
    },
    {
      key: 'roles',
      label: 'Roles',
      render: (user) => {
        const roles = Array.isArray(user.roles) ? user.roles : [];
        if (roles.length === 0) {
          return <span className="text-gray-400">No roles</span>;
        }
        return (
          <div className="flex flex-wrap gap-1">
            {roles.map((role, idx) => (
              <Chip 
                key={role.id} 
                size="small" 
                color={idx % 2 === 0 ? 'primary' : 'secondary'} 
                variant="filled"
                className="transition-all duration-300 hover:scale-110"
                style={{ animationDelay: `${idx * 100}ms` }}
                label={role.name}
              />
            ))}
          </div>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (user) => (
        <TableRowActions
          iconSize="sm"
          deletePermission={USER_PERMISSIONS.DELETE}
          onDelete={() => {
            setSelectedUser(user);
            setShowDeleteModal(true);
          }}
        >
          <PermissionGuard permission={USER_PERMISSIONS.CREATE}>
            <TableIconButton
              iconClass="ti ti-building-bridge"
              iconSize="sm"
              color="primary"
              onClick={() => {
                setSelectedUser(user);
                setShowAssignEntityModal(true);
              }}
              aria-label="Assign to branch/subcentre/HQ"
            />
          </PermissionGuard>
          <PermissionGuard permission={USER_PERMISSIONS.MANAGE_ROLES}>
            <TableIconButton
              iconClass="ti ti-user-check"
              iconSize="sm"
              color="primary"
              onClick={() => {
                setSelectedUser(user);
                setShowAssignRolesModal(true);
              }}
              aria-label="Roles"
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
        <PermissionGuard permission={USER_PERMISSIONS.CREATE}>
          <Button 
            color="primary" 
            variant="contained"
            size="medium"
            onClick={() => setShowCreateModal(true)}
          >
            <i className="ti ti-plus"></i>
            <span>Create User</span>
          </Button>
        </PermissionGuard>
      </div>

      <DataTable
          data={users}
          columns={columns}
          isLoading={loading}
          emptyMessage="No users found"
          keyExtractor={(user) => user.id}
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

      <CreateUserModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          loadUsers();
        }}
        roles={roles}
      />

      {selectedUser && (
        <AssignEntityModal
          isOpen={showAssignEntityModal}
          onClose={() => {
            setShowAssignEntityModal(false);
            setSelectedUser(null);
          }}
          onSuccess={() => {
            setShowAssignEntityModal(false);
            setSelectedUser(null);
            loadUsers();
          }}
          user={selectedUser}
        />
      )}
      {selectedUser && (
        <AssignRolesModal
          isOpen={showAssignRolesModal}
          onClose={() => {
            setShowAssignRolesModal(false);
            setSelectedUser(null);
          }}
          onSuccess={() => {
            setShowAssignRolesModal(false);
            setSelectedUser(null);
            loadUsers();
          }}
          user={selectedUser}
          roles={roles}
        />
      )}

      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedUser(null);
        }}
        title="Delete User"
        footer={
          <ModalFooterButtons
            onCancel={() => {
              setShowDeleteModal(false);
              setSelectedUser(null);
            }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
            isLoading={false}
          />
        }
      >
        <p>Are you sure you want to delete user <strong>{selectedUser?.email}</strong>?</p>
        <p className="text-sm text-gray-500 mt-2">This action cannot be undone.</p>
      </Modal>
    </div>
  );
};
