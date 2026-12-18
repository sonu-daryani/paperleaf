import { useState, useEffect, useRef } from 'react';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { FormField } from '../../../components/molecules/FormField';
import { Alert } from '../../../components/molecules/Alert';
import { rolesApi, type CreateRoleRequest } from '../../../services/rolesApi';
import type { Role, Permission } from '../../../services/usersApi';

// ---------------------------------------------------------------------------
// PermissionCheckboxGrid
// ---------------------------------------------------------------------------

interface PermissionCheckboxGridProps {
  permissions: Permission[];
  selectedNames: string[];
  onChange: (names: string[]) => void;
}

const ACTION_ORDER = ['read', 'create', 'write', 'update', 'delete', 'manage', 'status-update'];

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function getResource(p: Permission): string {
  if (p.resource) return p.resource;
  const idx = p.name.lastIndexOf(':');
  return idx > -1 ? p.name.slice(0, idx) : p.name;
}

function getAction(p: Permission): string {
  if (p.action) return p.action;
  const idx = p.name.lastIndexOf(':');
  return idx > -1 ? p.name.slice(idx + 1) : '';
}

function groupByResource(permissions: Permission[]): Map<string, Permission[]> {
  const map = new Map<string, Permission[]>();
  for (const p of permissions) {
    const res = getResource(p);
    if (!map.has(res)) map.set(res, []);
    map.get(res)!.push(p);
  }
  // Sort actions within each group
  for (const [, perms] of map) {
    perms.sort((a, b) => {
      const ai = ACTION_ORDER.indexOf(getAction(a));
      const bi = ACTION_ORDER.indexOf(getAction(b));
      const aIdx = ai === -1 ? 99 : ai;
      const bIdx = bi === -1 ? 99 : bi;
      return aIdx !== bIdx ? aIdx - bIdx : getAction(a).localeCompare(getAction(b));
    });
  }
  return new Map([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

const IndeterminateCheckbox = ({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) => {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <input type="checkbox" ref={ref} checked={checked} onChange={onChange} />;
};

const PermissionCheckboxGrid = ({ permissions, selectedNames, onChange }: PermissionCheckboxGridProps) => {
  const permList = Array.isArray(permissions) ? permissions : [];
  const grouped = groupByResource(permList);
  const selectedSet = new Set(selectedNames);

  const togglePermission = (name: string, checked: boolean) => {
    const next = new Set(selectedSet);
    checked ? next.add(name) : next.delete(name);
    onChange([...next]);
  };

  const toggleSection = (sectionPerms: Permission[], checked: boolean) => {
    const next = new Set(selectedSet);
    for (const p of sectionPerms) {
      checked ? next.add(p.name) : next.delete(p.name);
    }
    onChange([...next]);
  };

  if (grouped.size === 0) {
    return <p className="text-muted small">No permissions available.</p>;
  }

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <label className="form-label mb-0 fw-semibold">Permissions</label>
        <small className="text-muted">{selectedNames.length} selected</small>
      </div>
      <div
        className="border rounded p-3"
        style={{ maxHeight: '420px', overflowY: 'auto', background: '#fafafa' }}
      >
        <div className="row g-3">
          {[...grouped.entries()].map(([resource, perms]) => {
            const allSelected = perms.every((p) => selectedSet.has(p.name));
            const someSelected = perms.some((p) => selectedSet.has(p.name));
            return (
              <div className="col-12 col-sm-6" key={resource}>
                <div
                  className="border rounded p-2 h-100"
                  style={{ background: '#fff', fontSize: '0.85rem' }}
                >
                  {/* Section header */}
                  <div
                    className="d-flex align-items-center gap-2 pb-2 mb-2"
                    style={{ borderBottom: '1px solid #e9ecef' }}
                  >
                    <IndeterminateCheckbox
                      checked={allSelected}
                      indeterminate={!allSelected && someSelected}
                      onChange={(e) => toggleSection(perms, e.target.checked)}
                    />
                    <span className="fw-semibold text-capitalize" style={{ fontSize: '0.875rem' }}>
                      {resource.replace(/-/g, ' ')}
                    </span>
                  </div>
                  {/* Action checkboxes */}
                  <div className="d-flex flex-wrap gap-2">
                    {perms.map((p) => (
                      <label
                        key={p.name}
                        className="d-flex align-items-center gap-1"
                        style={{ cursor: 'pointer', userSelect: 'none', minWidth: '80px' }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedSet.has(p.name)}
                          onChange={(e) => togglePermission(p.name, e.target.checked)}
                        />
                        <span className="text-capitalize">{capitalize(getAction(p) || p.name)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface CreateRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  permissions: Permission[];
}

export const CreateRoleModal = ({ isOpen, onClose, onSuccess, permissions }: CreateRoleModalProps) => {
  const permissionsList = Array.isArray(permissions) ? permissions : [];
  const [formData, setFormData] = useState<CreateRoleRequest>({
    name: '',
    description: '',
    permission_names: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await rolesApi.createRole(formData);
      setFormData({ name: '', description: '', permission_names: [] });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create role');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ name: '', description: '', permission_names: [] });
    setError(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create Role"
      size="xl"
      footer={
        <ModalFooterButtons
          onCancel={handleClose}
          onConfirm={handleSubmit}
          confirmLabel="Create"
          isLoading={loading}
        />
      }
    >
      {error && <Alert message={error} className="mb-4" />}
      <FormField
        label="Name"
        type="text"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
        autoFocus
        placeholder="e.g., admin, manager"
      />
      <FormField
        label="Description"
        type="textarea"
        value={formData.description || ''}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        placeholder="Enter role description"
      />
      <div className="mb-4">
        <PermissionCheckboxGrid
          permissions={permissionsList}
          selectedNames={formData.permission_names || []}
          onChange={(names) => setFormData({ ...formData, permission_names: names })}
        />
      </div>
    </Modal>
  );
};

interface EditRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  role: Role;
}

export const EditRoleModal = ({ isOpen, onClose, onSuccess, role }: EditRoleModalProps) => {
  const [formData, setFormData] = useState({ name: role.name, description: role.description || '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFormData({ name: role.name, description: role.description || '' });
  }, [role]);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await rolesApi.updateRole(role.id, formData);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setError(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Edit Role"
      size="lg"
      footer={
        <ModalFooterButtons
          onCancel={handleClose}
          onConfirm={handleSubmit}
          confirmLabel="Update"
          isLoading={loading}
        />
      }
    >
      {error && <Alert message={error} className="mb-4" />}
      <FormField
        label="Name"
        type="text"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
        autoFocus
      />
      <FormField
        label="Description"
        type="textarea"
        value={formData.description}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
      />
    </Modal>
  );
};

interface AssignPermissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  role: Role;
  permissions: Permission[];
}

export const AssignPermissionsModal = ({
  isOpen,
  onClose,
  onSuccess,
  role,
  permissions,
}: AssignPermissionsModalProps) => {
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(
    Array.isArray(role.permissions) ? role.permissions.map((p) => p.name) : []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedPermissions(
      Array.isArray(role.permissions) ? role.permissions.map((p) => p.name) : []
    );
  }, [role]);

  const permissionsList = Array.isArray(permissions) ? permissions : [];

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await rolesApi.assignRolePermissions(role.id, selectedPermissions);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign permissions');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Assign Permissions — ${role.name}`}
      size="xl"
      footer={
        <ModalFooterButtons
          onCancel={onClose}
          onConfirm={handleSubmit}
          confirmLabel="Assign Permissions"
          isLoading={loading}
        />
      }
    >
      {error && <Alert message={error} className="mb-4" />}
      <div className="mb-4">
        <PermissionCheckboxGrid
          permissions={permissionsList}
          selectedNames={selectedPermissions}
          onChange={setSelectedPermissions}
        />
      </div>
    </Modal>
  );
};
