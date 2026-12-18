import { useState, useEffect } from 'react';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { FormField } from '../../../components/molecules/FormField';
import { Autocomplete, type AutocompleteOption } from '../../../components/molecules/Autocomplete';
import { Alert } from '../../../components/molecules/Alert';
import { permissionsApi, type CreatePermissionRequest, type ResourceActionResponse } from '../../../services/permissionsApi';
import type { Permission } from '../../../services/usersApi';

interface CreatePermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreatePermissionModal = ({ isOpen, onClose, onSuccess }: CreatePermissionModalProps) => {
  const [formData, setFormData] = useState<CreatePermissionRequest>({
    name: '',
    description: '',
    resource: '',
    action: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resources, setResources] = useState<ResourceActionResponse[]>([]);
  const [loadingResources, setLoadingResources] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadResources();
    }
  }, [isOpen]);

  const loadResources = async () => {
    try {
      setLoadingResources(true);
      const data = await permissionsApi.getResourcesWithActions();
      setResources(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load resources:', err);
      setResources([]);
    } finally {
      setLoadingResources(false);
    }
  };

  const resourcesList = Array.isArray(resources) ? resources : [];
  const resourceOptions: AutocompleteOption[] = resourcesList.map((r) => ({
    value: r.resource,
    label: r.resource,
  }));

  const selectedResource = resourcesList.find((r) => r.resource === formData.resource);
  const actionOptions: AutocompleteOption[] = selectedResource && Array.isArray(selectedResource.actions)
    ? selectedResource.actions.map((action) => ({
        value: action,
        label: action,
      }))
    : [];

  const handleResourceChange = (resource: string | number | null) => {
    const resourceStr = resource ? String(resource) : '';
    setFormData((prev) => {
      const newData = { ...prev, resource: resourceStr, action: '' };
      // Clear name when resource changes
      newData.name = '';
      return newData;
    });
  };

  const handleActionChange = (action: string | number | null) => {
    const actionStr = action ? String(action) : '';
    const name = formData.resource ? `${formData.resource}:${actionStr}` : '';
    setFormData({ ...formData, action: actionStr, name });
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await permissionsApi.createPermission(formData);
      setFormData({ name: '', description: '', resource: '', action: '' });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create permission');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ name: '', description: '', resource: '', action: '' });
    setError(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create Permission"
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
        label="Name"
        type="text"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        required
        autoFocus
        placeholder="e.g., user:create"
        helperText="Format: resource:action (e.g., user:create, role:read). Auto-generated when resource and action are selected."
      />
      <FormField
        label="Description"
        type="textarea"
        value={formData.description || ''}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        placeholder="Enter permission description"
      />
      <div className="grid grid-cols-2 gap-4">
        <div className="mb-4">
          <Autocomplete
            label="Resource"
            value={formData.resource || null}
            onChange={handleResourceChange}
            options={resourceOptions}
            placeholder={loadingResources ? 'Loading resources...' : 'Select resource'}
            helperText={loadingResources ? 'Loading resources...' : undefined}
            loading={loadingResources}
          />
        </div>
        <div className="mb-4">
          <Autocomplete
            label="Action"
            value={formData.action || null}
            onChange={handleActionChange}
            options={actionOptions}
            placeholder={formData.resource ? 'Select action' : 'Select resource first'}
            helperText={!formData.resource ? 'Please select a resource first' : undefined}
            disabled={!formData.resource}
          />
        </div>
      </div>
    </Modal>
  );
};

interface EditPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  permission: Permission;
}

export const EditPermissionModal = ({ isOpen, onClose, onSuccess, permission }: EditPermissionModalProps) => {
  const [formData, setFormData] = useState({
    name: permission.name,
    description: permission.description || '',
    resource: permission.resource || '',
    action: permission.action || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resources, setResources] = useState<ResourceActionResponse[]>([]);
  const [loadingResources, setLoadingResources] = useState(false);

  useEffect(() => {
    setFormData({
      name: permission.name,
      description: permission.description || '',
      resource: permission.resource || '',
      action: permission.action || '',
    });
  }, [permission]);

  useEffect(() => {
    if (isOpen) {
      loadResources();
    }
  }, [isOpen]);

  const loadResources = async () => {
    try {
      setLoadingResources(true);
      const data = await permissionsApi.getResourcesWithActions();
      setResources(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load resources:', err);
      setResources([]);
    } finally {
      setLoadingResources(false);
    }
  };

  const resourcesList = Array.isArray(resources) ? resources : [];
  const resourceOptions: AutocompleteOption[] = resourcesList.map((r) => ({
    value: r.resource,
    label: r.resource,
  }));

  const selectedResource = resourcesList.find((r) => r.resource === formData.resource);
  const actionOptions: AutocompleteOption[] = selectedResource && Array.isArray(selectedResource.actions)
    ? selectedResource.actions.map((action) => ({
        value: action,
        label: action,
      }))
    : [];

  const handleResourceChange = (resource: string | number | null) => {
    const resourceStr = resource ? String(resource) : '';
    setFormData((prev) => {
      const newData = { ...prev, resource: resourceStr, action: '' };
      // Clear name when resource changes
      newData.name = '';
      return newData;
    });
  };

  const handleActionChange = (action: string | number | null) => {
    const actionStr = action ? String(action) : '';
    const name = formData.resource ? `${formData.resource}:${actionStr}` : '';
    setFormData({ ...formData, action: actionStr, name });
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await permissionsApi.updatePermission(permission.id, formData);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update permission');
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
      title="Edit Permission"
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
        helperText="Format: resource:action (e.g., user:create, role:read). Auto-generated when resource and action are selected."
      />
      <FormField
        label="Description"
        type="textarea"
        value={formData.description}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
      />
      <div className="grid grid-cols-2 gap-4">
        <div className="mb-4">
          <Autocomplete
            label="Resource"
            value={formData.resource || null}
            onChange={handleResourceChange}
            options={resourceOptions}
            placeholder={loadingResources ? 'Loading resources...' : 'Select resource'}
            helperText={loadingResources ? 'Loading resources...' : undefined}
            loading={loadingResources}
          />
        </div>
        <div className="mb-4">
          <Autocomplete
            label="Action"
            value={formData.action || null}
            onChange={handleActionChange}
            options={actionOptions}
            placeholder={formData.resource ? 'Select action' : 'Select resource first'}
            helperText={!formData.resource ? 'Please select a resource first' : undefined}
            disabled={!formData.resource}
          />
        </div>
      </div>
    </Modal>
  );
};
