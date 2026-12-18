import { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal, ModalFooterButtons } from '../../../components/molecules/Modal';
import { FieldController } from '../../../components/molecules/FieldController';
import { Alert } from '../../../components/molecules/Alert';
import { productCreateSchema, productUpdateSchema } from '../../../utils/validationSchemas';
import {
  catalogueApi,
  type Product,
  type ProductCreate,
  type ProductUpdate,
  type Category,
} from '../../../services/catalogueApi';
import type { PaginatedResponse } from '../../../services/catalogueApi';

function toCategoryList(data: Category[] | PaginatedResponse<Category>): Category[] {
  return Array.isArray(data) ? data : (data as PaginatedResponse<Category>)?.items ?? [];
}

type PriceField = number | '' | undefined;
type ProductCreateForm = Omit<ProductCreate, 'inr' | 'usd' | 'euro' | 'cad' | 'aud' | 'nzd' | 'sgd' | 'aed' | 'gbp'> & { inr?: PriceField; usd?: PriceField; euro?: PriceField; cad?: PriceField; aud?: PriceField; nzd?: PriceField; sgd?: PriceField; aed?: PriceField; gbp?: PriceField };
type ProductUpdateForm = Omit<ProductUpdate, 'inr' | 'usd' | 'euro' | 'cad' | 'aud' | 'nzd' | 'sgd' | 'aed' | 'gbp'> & { inr?: PriceField; usd?: PriceField; euro?: PriceField; cad?: PriceField; aud?: PriceField; nzd?: PriceField; sgd?: PriceField; aed?: PriceField; gbp?: PriceField };

const PRICE_CURRENCIES = [
  { key: 'inr', label: 'INR' },
  { key: 'usd', label: 'USD' },
  { key: 'euro', label: 'EURO' },
  { key: 'cad', label: 'CAD' },
  { key: 'aud', label: 'AUD' },
  { key: 'nzd', label: 'NZD' },
  { key: 'sgd', label: 'SGD' },
  { key: 'aed', label: 'AED' },
  { key: 'gbp', label: 'GBP' },
] as const;

interface CreateProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** When present (e.g. from URL ?categoryId=<uuid>), category dropdown is pre-selected. */
  initialCategoryId?: string;
}

export const CreateProductModal = ({
  isOpen,
  onClose,
  onSuccess,
  initialCategoryId,
}: CreateProductModalProps) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadCategories, setLoadCategories] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const defaultCategoryId = initialCategoryId?.trim() ? initialCategoryId : '';

  const methods = useForm<ProductCreateForm>({
    resolver: zodResolver(productCreateSchema),
    defaultValues: {
      category_id: defaultCategoryId,
      name: '',
      code: '',
      inr: undefined, usd: undefined, euro: undefined, cad: undefined, aud: undefined, nzd: undefined, sgd: undefined, aed: undefined, gbp: undefined,
      status: 'active',
      image: '',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, setValue, watch, formState: { isValid } } = methods;
  const uploadedImage = watch('image');

  useEffect(() => {
    if (!isOpen) return;
    setLoadCategories(true);
    catalogueApi
      .getCategories(1, 100, false)
      .then((data) => setCategories(toCategoryList(data)))
      .catch(() => setCategories([]))
      .finally(() => setLoadCategories(false));
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      reset({
        category_id: initialCategoryId?.trim() ? initialCategoryId : '',
        name: '',
        code: '',
        inr: undefined, usd: undefined, euro: undefined, cad: undefined, aud: undefined, nzd: undefined, sgd: undefined, aed: undefined, gbp: undefined,
        status: 'active',
        image: '',
      });
    }
  }, [isOpen, initialCategoryId, reset]);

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

  const toNum = (v: PriceField) => (v === '' || v === undefined ? undefined : Number(v));

  const onSubmit = async (data: ProductCreateForm) => {
    try {
      setLoading(true);
      setError(null);
      await catalogueApi.createProduct({
        category_id: data.category_id,
        name: data.name,
        code: data.code,
        inr: toNum(data.inr), usd: toNum(data.usd), euro: toNum(data.euro), cad: toNum(data.cad),
        aud: toNum(data.aud), nzd: toNum(data.nzd), sgd: toNum(data.sgd), aed: toNum(data.aed), gbp: toNum(data.gbp),
        status: data.status,
        image: data.image || undefined,
      });
      reset();
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    setError(null);
    onClose();
  };

  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Create Product"
        size="lg"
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
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldController name="category_id" type="autocomplete" label="Category" options={categoryOptions} placeholder="Select category" required disabled={loadCategories} loading={loadCategories} />
          <div className="pl-form-grid pl-form-grid--2col">
            <FieldController name="code" type="text" label="Product Code" required placeholder="Code" />
            <FieldController name="name" type="text" label="Product Name" required autoFocus placeholder="Product name" />
          </div>
          <div className="pl-form-grid pl-form-grid--2col">
            {PRICE_CURRENCIES.map((c) => (
              <FieldController key={c.key} name={c.key} type="number" label={`Selling Price (${c.label})`} placeholder="0.00" />
            ))}
          </div>
          <div className="pl-form-grid pl-form-grid--2col">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Upload Cover (png, jpg)</label>
              <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="form-control" onChange={handleFileChange} disabled={uploading} />
              {uploading && <p className="text-sm text-gray-500 mt-1">Uploading...</p>}
              {uploadedImage && <p className="text-sm text-green-600 mt-1">Uploaded: {uploadedImage}</p>}
            </div>
            <FieldController name="status" type="autocomplete" label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} placeholder="Select status" required />
          </div>
        </form>
      </Modal>
    </FormProvider>
  );
};

interface EditProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  product: Product | null;
}

export const EditProductModal = ({ isOpen, onClose, onSuccess, product }: EditProductModalProps) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadCategories, setLoadCategories] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = useForm<ProductUpdateForm>({
    resolver: zodResolver(productUpdateSchema),
    defaultValues: {
      category_id: undefined,
      name: '',
      code: '',
      inr: undefined, usd: undefined, euro: undefined, cad: undefined, aud: undefined, nzd: undefined, sgd: undefined, aed: undefined, gbp: undefined,
      status: 'active',
      image: '',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, setValue, watch, formState: { isValid } } = methods;
  const uploadedImage = watch('image');

  useEffect(() => {
    if (!isOpen) return;
    setLoadCategories(true);
    catalogueApi
      .getCategories(1, 100, false)
      .then((data) => setCategories(toCategoryList(data)))
      .catch(() => setCategories([]))
      .finally(() => setLoadCategories(false));
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && product) {
      reset({
        category_id: product.category_id,
        name: product.name,
        code: product.code ?? '',
        inr: product.inr ?? undefined, usd: product.usd ?? undefined, euro: product.euro ?? undefined, cad: product.cad ?? undefined,
        aud: product.aud ?? undefined, nzd: product.nzd ?? undefined, sgd: product.sgd ?? undefined, aed: product.aed ?? undefined, gbp: product.gbp ?? undefined,
        status: product.status ?? 'active',
        image: product.image ?? '',
      });
    }
  }, [isOpen, product, reset]);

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

  const toNum = (v: PriceField) => (v === '' || v === undefined ? undefined : Number(v));

  const onSubmit = async (data: ProductUpdateForm) => {
    if (!product) return;
    try {
      setLoading(true);
      setError(null);
      await catalogueApi.updateProduct(product.id, {
        category_id: data.category_id,
        name: data.name,
        code: data.code || undefined,
        inr: toNum(data.inr), usd: toNum(data.usd), euro: toNum(data.euro), cad: toNum(data.cad),
        aud: toNum(data.aud), nzd: toNum(data.nzd), sgd: toNum(data.sgd), aed: toNum(data.aed), gbp: toNum(data.gbp),
        status: data.status,
        image: data.image || undefined,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update product');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setError(null);
    onClose();
  };

  if (!product) return null;

  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));

  return (
    <FormProvider {...methods}>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Edit Product"
        size="lg"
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
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldController name="category_id" type="autocomplete" label="Category" options={categoryOptions} placeholder="Select category" required disabled={loadCategories} loading={loadCategories} />
          <div className="pl-form-grid pl-form-grid--2col">
            <FieldController name="code" type="text" label="Product Code" required />
            <FieldController name="name" type="text" label="Product Name" required autoFocus />
          </div>
          <div className="pl-form-grid pl-form-grid--2col">
            {PRICE_CURRENCIES.map((c) => (
              <FieldController key={c.key} name={c.key} type="number" label={`Selling Price (${c.label})`} placeholder="0.00" />
            ))}
          </div>
          <div className="pl-form-grid pl-form-grid--2col">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Upload Cover (png, jpg)</label>
              <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="form-control" onChange={handleFileChange} disabled={uploading} />
              {uploading && <p className="text-sm text-gray-500 mt-1">Uploading...</p>}
              {uploadedImage && <p className="text-sm text-green-600 mt-1">Uploaded: {uploadedImage}</p>}
            </div>
            <FieldController name="status" type="autocomplete" label="Status" options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} placeholder="Select status" required />
          </div>
        </form>
      </Modal>
    </FormProvider>
  );
};
