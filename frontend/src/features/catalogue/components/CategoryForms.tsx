import { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { FieldController } from '../../../components/molecules/FieldController';
import { Form } from '../../../components/molecules/Form';
import { Alert } from '../../../components/molecules/Alert';
import { categoryCreateSchema, categoryUpdateSchema } from '../../../utils/validationSchemas';
import { catalogueApi, type Category, type CategoryCreate, type CategoryUpdate } from '../../../services/catalogueApi';

type CategoryCreateForm = CategoryCreate & { image?: string };
type CategoryUpdateForm = CategoryUpdate & { image?: string };

interface CreateCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateCategoryModal = ({ isOpen, onClose, onSuccess }: CreateCategoryModalProps) => {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<CategoryCreateForm>({
    resolver: zodResolver(categoryCreateSchema),
    defaultValues: {
      name: '',
      code: '',
      status: 'active',
      image: '',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, setValue, watch, formState: { isValid } } = methods;
  const uploadedImage = watch('image');

  useEffect(() => {
    if (isOpen) {
      reset({ name: '', code: '', status: 'active', image: '' });
    }
  }, [isOpen, reset]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      setError(null);
      const { path } = await catalogueApi.uploadImage(file);
      setValue('image', path, { shouldValidate: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const onSubmit = async (data: CategoryCreateForm) => {
    try {
      setLoading(true);
      setError(null);
      await catalogueApi.createCategory({
        name: data.name,
        code: data.code,
        status: data.status,
        image: data.image || undefined,
      });
      reset();
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create category');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    setError(null);
    onClose();
  };

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Create Category"
        size="md"
        footer={
          <ModalFooterButtons
            onCancel={handleClose}
            onConfirm={handleSubmit(onSubmit)}
            confirmLabel="Create"
            isLoading={loading}
            disabled={!isValid}
          />
        }
      >
        {error && <Alert message={error} className="mb-4" />}
        <Form onSubmit={handleSubmit(onSubmit)}>
          <FieldController
            name="name"
            type="text"
            label="Name"
            required
            autoFocus
            placeholder="Category name"
          />
          <FieldController
            name="code"
            type="text"
            label="Code"
            required
            placeholder="Code"
          />
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              className="form-control"
              onChange={handleFileChange}
              disabled={uploading}
            />
            {uploading && <p className="text-sm text-gray-500 mt-1">Uploading...</p>}
            {uploadedImage && (
              <p className="text-sm text-green-600 mt-1">Uploaded: {uploadedImage}</p>
            )}
          </div>
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select status"
            required
          />
        </Form>
      </Modal>
    </FormProvider>
  );
};

interface EditCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  category: Category | null;
}

export const EditCategoryModal = ({ isOpen, onClose, onSuccess, category }: EditCategoryModalProps) => {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<CategoryUpdateForm>({
    resolver: zodResolver(categoryUpdateSchema),
    defaultValues: {
      name: '',
      code: '',
      status: 'active',
      image: '',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, setValue, watch, formState: { isValid } } = methods;
  const uploadedImage = watch('image');

  useEffect(() => {
    if (isOpen && category) {
      reset({
        name: category.name,
        code: category.code ?? '',
        status: category.status ?? 'active',
        image: category.image ?? '',
      });
    }
  }, [isOpen, category, reset]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      setError(null);
      const { path } = await catalogueApi.uploadImage(file);
      setValue('image', path, { shouldValidate: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const onSubmit = async (data: CategoryUpdateForm) => {
    if (!category) return;
    try {
      setLoading(true);
      setError(null);
      await catalogueApi.updateCategory(category.id, {
        name: data.name,
        code: data.code || undefined,
        status: data.status,
        image: data.image || undefined,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update category');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setError(null);
    onClose();
  };

  if (!category) return null;

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Edit Category"
        size="md"
        footer={
          <ModalFooterButtons
            onCancel={handleClose}
            onConfirm={handleSubmit(onSubmit)}
            confirmLabel="Update"
            isLoading={loading}
            disabled={!isValid}
          />
        }
      >
        {error && <Alert message={error} className="mb-4" />}
        <Form onSubmit={handleSubmit(onSubmit)}>
          <FieldController
            name="name"
            type="text"
            label="Name"
            required
            autoFocus
          />
          <FieldController
            name="code"
            type="text"
            label="Code"
            required
          />
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              className="form-control"
              onChange={handleFileChange}
              disabled={uploading}
            />
            {uploading && <p className="text-sm text-gray-500 mt-1">Uploading...</p>}
            {uploadedImage && (
              <p className="text-sm text-green-600 mt-1">Uploaded: {uploadedImage}</p>
            )}
          </div>
          <FieldController
            name="status"
            type="autocomplete"
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            placeholder="Select status"
            required
          />
        </Form>
      </Modal>
    </FormProvider>
  );
};
