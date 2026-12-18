import { useState, useEffect } from 'react';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { FormField } from '../../../components/molecules/FormField';
import { MultiSelect, type SelectOption } from '../../../components/molecules/MultiSelect';
import { Alert } from '../../../components/molecules/Alert';
import { Autocomplete } from '../../../components/molecules/Autocomplete';
import { toAutocompleteInfiniteScrollProps } from '../../../hooks/useInfiniteScroll';
import {
  useDirectoryBranchesInfiniteScroll,
  useDirectorySubcentresInfiniteScroll,
  mapBranchesToAutocompleteOptions,
  mapSubcentresToAutocompleteOptions,
} from '../../../hooks/useDirectoryInfiniteScroll';
import { usersApi, type User, type CreateUserRequest, type UpdateUserRequest } from '../../../services/usersApi';
import { getUserBranchIds, getUserSubcentreIds } from '../../../utils/userEntity';
import type { Role } from '../../../services/usersApi';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  roles: Role[];
}

export const CreateUserModal = ({ isOpen, onClose, onSuccess, roles }: CreateUserModalProps) => {
  const [formData, setFormData] = useState<CreateUserRequest>({
    email: '',
    password: '',
    role_names: [],
    branchId: null,
    subcentreId: null,
  });
  const [entityType, setEntityType] = useState<'hq' | 'branch' | 'subcentre' | 'multi'>('hq');
  const [multiBranchIds, setMultiBranchIds] = useState<string[]>([]);
  const [multiSubcentreIds, setMultiSubcentreIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branchSearch, setBranchSearch] = useState('');
  const [subcentreSearch, setSubcentreSearch] = useState('');

  const branchesScroll = useDirectoryBranchesInfiniteScroll({
    search: branchSearch,
    enabled: isOpen && (entityType === 'branch' || entityType === 'multi'),
    dependencies: [branchSearch],
  });
  const subcentresScroll = useDirectorySubcentresInfiniteScroll({
    search: subcentreSearch,
    enabled: isOpen && (entityType === 'subcentre' || entityType === 'multi'),
    dependencies: [subcentreSearch],
  });

  const branchOptions = mapBranchesToAutocompleteOptions(branchesScroll.data);
  const subcentreOptions = mapSubcentresToAutocompleteOptions(subcentresScroll.data);
  const branchInfiniteScroll = toAutocompleteInfiniteScrollProps(branchesScroll);
  const subcentreInfiniteScroll = toAutocompleteInfiniteScrollProps(subcentresScroll);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      const payload: CreateUserRequest = { ...formData };
      delete payload.branchIds;
      delete payload.subcentreIds;
      if (entityType === 'hq') {
        payload.branchId = undefined;
        payload.subcentreId = undefined;
      } else if (entityType === 'branch') {
        const v = formData.branchId;
        payload.branchIds = v != null ? [v] : undefined;
        payload.subcentreIds = undefined;
        payload.branchId = undefined;
        payload.subcentreId = undefined;
      } else if (entityType === 'subcentre') {
        const v = formData.subcentreId;
        payload.subcentreIds = v != null ? [v] : undefined;
        payload.branchIds = undefined;
        payload.branchId = undefined;
        payload.subcentreId = undefined;
      } else {
        if (multiBranchIds.length === 0 && multiSubcentreIds.length === 0) {
          setError('Select at least one branch or subcentre');
          setLoading(false);
          return;
        }
        payload.branchIds = multiBranchIds.length ? multiBranchIds : undefined;
        payload.subcentreIds = multiSubcentreIds.length ? multiSubcentreIds : undefined;
        payload.branchId = undefined;
        payload.subcentreId = undefined;
      }
      await usersApi.createUser(payload);
      setFormData({ email: '', password: '', role_names: [], branchId: null, subcentreId: null });
      setEntityType('hq');
      setMultiBranchIds([]);
      setMultiSubcentreIds([]);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ email: '', password: '', role_names: [], branchId: null, subcentreId: null });
    setEntityType('hq');
    setMultiBranchIds([]);
    setMultiSubcentreIds([]);
    setError(null);
    onClose();
  };

  const rolesList = Array.isArray(roles) ? roles : [];
  const roleOptions: SelectOption[] = rolesList.map((role) => ({
    value: role.name,
    label: role.name,
    description: role.description || undefined,
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create User"
      size="lg"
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
        label="Email"
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        required
        autoFocus
      />
      <FormField
        label="Password"
        type="password"
        value={formData.password}
        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        required
        minLength={6}
        helperText="Minimum 6 characters"
      />
      <div className="mb-4">
        <MultiSelect
          label="Roles"
          options={roleOptions}
          selectedValues={formData.role_names || []}
          onChange={(values) => setFormData({ ...formData, role_names: values })}
          placeholder="Select roles"
          helperText="Select one or more roles for this user"
        />
      </div>
      <div className="mb-4">
        <label className="form-label d-block mb-2">Assign to</label>
        <div className="d-flex flex-wrap gap-3 align-items-center mb-2">
          <label className="form-check mb-0">
            <input
              type="radio"
              name="entityType"
              className="form-check-input"
              checked={entityType === 'hq'}
              onChange={() => {
                setEntityType('hq');
                setFormData((p) => ({ ...p, branchId: null, subcentreId: null }));
                setMultiBranchIds([]);
                setMultiSubcentreIds([]);
              }}
            />
            <span className="form-check-label">HQ</span>
          </label>
          <label className="form-check mb-0">
            <input
              type="radio"
              name="entityType"
              className="form-check-input"
              checked={entityType === 'branch'}
              onChange={() => {
                setEntityType('branch');
                setFormData((p) => ({ ...p, subcentreId: null }));
                setMultiBranchIds([]);
                setMultiSubcentreIds([]);
              }}
            />
            <span className="form-check-label">Branch</span>
          </label>
          <label className="form-check mb-0">
            <input
              type="radio"
              name="entityType"
              className="form-check-input"
              checked={entityType === 'subcentre'}
              onChange={() => {
                setEntityType('subcentre');
                setFormData((p) => ({ ...p, branchId: null }));
                setMultiBranchIds([]);
                setMultiSubcentreIds([]);
              }}
            />
            <span className="form-check-label">Subcentre</span>
          </label>
          <label className="form-check mb-0">
            <input
              type="radio"
              name="entityType"
              className="form-check-input"
              checked={entityType === 'multi'}
              onChange={() => {
                setEntityType('multi');
                setFormData((p) => ({ ...p, branchId: null, subcentreId: null }));
              }}
            />
            <span className="form-check-label">Multiple</span>
          </label>
        </div>
        {entityType === 'branch' && (
          <Autocomplete
            label="Branch"
            value={formData.branchId ?? null}
            onChange={(v) =>
              setFormData((p) => ({ ...p, branchId: v != null ? (typeof v === 'number' ? v : String(v)) : null }))
            }
            options={branchOptions}
            placeholder="Select branch"
            containerClassName="mb-0"
            loading={branchesScroll.loading}
            inputValue={branchSearch}
            onInputChange={setBranchSearch}
            infiniteScroll={branchInfiniteScroll}
          />
        )}
        {entityType === 'subcentre' && (
          <Autocomplete
            label="Subcentre"
            value={formData.subcentreId ?? null}
            onChange={(v) =>
              setFormData((p) => ({ ...p, subcentreId: v != null ? (typeof v === 'number' ? v : String(v)) : null }))
            }
            options={subcentreOptions}
            placeholder="Select subcentre"
            containerClassName="mb-0"
            loading={subcentresScroll.loading}
            inputValue={subcentreSearch}
            onInputChange={setSubcentreSearch}
            infiniteScroll={subcentreInfiniteScroll}
          />
        )}
        {entityType === 'multi' && (
          <div className="mt-2">
            <Autocomplete
              label="Branches"
              multiple
              value={multiBranchIds}
              onChange={(values) => setMultiBranchIds(Array.isArray(values) ? values.map(String) : [])}
              options={branchOptions}
              placeholder="Search and select one or more branches"
              containerClassName="mb-3"
              loading={branchesScroll.loading}
              inputValue={branchSearch}
              onInputChange={setBranchSearch}
              infiniteScroll={branchInfiniteScroll}
            />
            <Autocomplete
              label="Subcentres"
              multiple
              value={multiSubcentreIds}
              onChange={(values) => setMultiSubcentreIds(Array.isArray(values) ? values.map(String) : [])}
              options={subcentreOptions}
              placeholder="Search and select one or more subcentres"
              helperText="At least one branch or subcentre required"
              containerClassName="mb-0"
              loading={subcentresScroll.loading}
              inputValue={subcentreSearch}
              onInputChange={setSubcentreSearch}
              infiniteScroll={subcentreInfiniteScroll}
            />
          </div>
        )}
      </div>
    </Modal>
  );
};

interface AssignRolesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user: User;
  roles: Role[];
}

export const AssignRolesModal = ({ isOpen, onClose, onSuccess, user, roles }: AssignRolesModalProps) => {
  const [selectedRoles, setSelectedRoles] = useState<string[]>(
    Array.isArray(user.roles) ? user.roles.map((r) => r.name) : []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rolesList = Array.isArray(roles) ? roles : [];
  const roleOptions: SelectOption[] = rolesList.map((role) => ({
    value: role.name,
    label: role.name,
    description: role.description || undefined,
  }));

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await usersApi.assignUserRoles(user.id, selectedRoles);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign roles');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Assign Roles to ${user.email}`}
      size="lg"
      footer={
        <ModalFooterButtons
          onCancel={onClose}
          onConfirm={handleSubmit}
          confirmLabel="Assign Roles"
          isLoading={loading}
        />
      }
    >
      {error && <Alert message={error} className="mb-4" />}
      <div className="mb-4">
        <MultiSelect
          label="Roles"
          options={roleOptions}
          selectedValues={selectedRoles}
          onChange={setSelectedRoles}
          placeholder="Select roles"
          helperText="Select one or more roles for this user"
        />
      </div>
    </Modal>
  );
};

interface AssignEntityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user: User;
}

export const AssignEntityModal = ({ isOpen, onClose, onSuccess, user }: AssignEntityModalProps) => {
  const [entityType, setEntityType] = useState<'hq' | 'assigned'>('hq');
  const [multiBranchIds, setMultiBranchIds] = useState<string[]>([]);
  const [multiSubcentreIds, setMultiSubcentreIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branchSearch, setBranchSearch] = useState('');
  const [subcentreSearch, setSubcentreSearch] = useState('');

  useEffect(() => {
    if (isOpen && user) {
      const nBranch = user.branchIds?.length ?? getUserBranchIds(user).length;
      const nSc = user.subcentreIds?.length ?? getUserSubcentreIds(user).length;
      if (nBranch === 0 && nSc === 0) {
        setEntityType('hq');
        setMultiBranchIds([]);
        setMultiSubcentreIds([]);
      } else {
        setEntityType('assigned');
        const bPub = user.branchPublicIds?.length
          ? user.branchPublicIds.map(String)
          : user.branchPublicId != null
            ? [String(user.branchPublicId)]
            : [];
        const sPub = user.subcentrePublicIds?.length
          ? user.subcentrePublicIds.map(String)
          : user.subcentrePublicId != null
            ? [String(user.subcentrePublicId)]
            : [];
        setMultiBranchIds(bPub);
        setMultiSubcentreIds(sPub);
      }
    }
  }, [
    isOpen,
    user?.id,
    user?.entityType,
    user?.branchId,
    user?.subcentreId,
    user?.branchIds,
    user?.subcentreIds,
    user?.branchPublicId,
    user?.subcentrePublicId,
    user?.branchPublicIds,
    user?.subcentrePublicIds,
  ]);

  const branchesScroll = useDirectoryBranchesInfiniteScroll({
    search: branchSearch,
    enabled: isOpen && entityType === 'assigned',
    dependencies: [branchSearch],
  });
  const subcentresScroll = useDirectorySubcentresInfiniteScroll({
    search: subcentreSearch,
    enabled: isOpen && entityType === 'assigned',
    dependencies: [subcentreSearch],
  });

  const branchOptions = mapBranchesToAutocompleteOptions(branchesScroll.data);
  const subcentreOptions = mapSubcentresToAutocompleteOptions(subcentresScroll.data);
  const branchInfiniteScroll = toAutocompleteInfiniteScrollProps(branchesScroll);
  const subcentreInfiniteScroll = toAutocompleteInfiniteScrollProps(subcentresScroll);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      let payload: UpdateUserRequest;
      if (entityType === 'hq') {
        payload = { branchIds: [], subcentreIds: [] };
      } else {
        if (multiBranchIds.length === 0 && multiSubcentreIds.length === 0) {
          setError('Select at least one branch or subcentre');
          setLoading(false);
          return;
        }
        payload = {
          branchIds: multiBranchIds,
          subcentreIds: multiSubcentreIds,
        };
      }
      await usersApi.updateUser(user.id, payload);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update assignment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Assign to branch/subcentre/HQ — ${user.email}`}
      size="lg"
      footer={
        <ModalFooterButtons
          onCancel={onClose}
          onConfirm={handleSubmit}
          confirmLabel="Save"
          isLoading={loading}
        />
      }
    >
      {error && <Alert message={error} className="mb-4" />}
      <div className="mb-4">
        <label className="form-label d-block mb-2">Assign to</label>
        <div className="d-flex flex-wrap gap-3 align-items-center mb-2">
          <label className="form-check mb-0">
            <input
              type="radio"
              name="entityTypeAssign"
              className="form-check-input"
              checked={entityType === 'hq'}
              onChange={() => {
                setEntityType('hq');
                setMultiBranchIds([]);
                setMultiSubcentreIds([]);
              }}
            />
            <span className="form-check-label">HQ</span>
          </label>
          <label className="form-check mb-0">
            <input
              type="radio"
              name="entityTypeAssign"
              className="form-check-input"
              checked={entityType === 'assigned'}
              onChange={() => {
                setEntityType('assigned');
              }}
            />
            <span className="form-check-label">Assigned entities</span>
          </label>
        </div>
        {entityType === 'assigned' && (
          <div className="mt-2">
            <Autocomplete
              label="Branches"
              multiple
              value={multiBranchIds}
              onChange={(values) => setMultiBranchIds(Array.isArray(values) ? values.map(String) : [])}
              options={branchOptions}
              placeholder="Search and select one or more branches"
              containerClassName="mb-3"
              loading={branchesScroll.loading}
              inputValue={branchSearch}
              onInputChange={setBranchSearch}
              infiniteScroll={branchInfiniteScroll}
            />
            <Autocomplete
              label="Subcentres"
              multiple
              value={multiSubcentreIds}
              onChange={(values) => setMultiSubcentreIds(Array.isArray(values) ? values.map(String) : [])}
              options={subcentreOptions}
              placeholder="Search and select one or more subcentres"
              helperText="At least one branch or subcentre required"
              containerClassName="mb-0"
              loading={subcentresScroll.loading}
              inputValue={subcentreSearch}
              onInputChange={setSubcentreSearch}
              infiniteScroll={subcentreInfiniteScroll}
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
