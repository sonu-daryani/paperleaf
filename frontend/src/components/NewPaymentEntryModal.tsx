import { useEffect, useState, useCallback } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { paymentLedgerEntrySchema } from '../utils/validationSchemas';
import { FormControlInput } from './atoms/FormControlInput';
import { Modal, ModalFooterButtons } from './molecules/Modal';
import { FieldController } from './molecules/FieldController';
import { createPaymentLedgerEntry, type PaymentLedgerEntryCreate } from '../services/paymentLedgerApi';
import { authApi } from '../services/authApi';
import {
  useDirectorySubcentresInfiniteScroll,
  mapSubcentresToAutocompleteOptions,
} from '../hooks/useDirectoryInfiniteScroll';
import { toAutocompleteInfiniteScrollProps } from '../hooks/infiniteScrollUtils';
import { Autocomplete } from './molecules/Autocomplete';
import { catalogueApi } from '../services/catalogueApi';
import type { z } from 'zod';

const PAYMENT_TYPE_OPTIONS = [
  { value: 'payment_in', label: 'Payment in' },
  { value: 'payment_out', label: 'Payment out' },
  { value: 'adjustment', label: 'Adjustment' },
] as const;

const TO_ENTITY_TYPE_OPTIONS = [
  { value: 'hq', label: 'HQ' },
  { value: 'subcentre', label: 'Subcentre' },
] as const;

function getImageUrlFromPath(path: string): string {
  const p = path.trim();
  if (p.startsWith('http://') || p.startsWith('https://')) {
    return p;
  }
  const base = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://localhost:8001');
  return base ? `${base}/${p}` : `/${p}`;
}

type PaymentEntryFormValues = z.infer<typeof paymentLedgerEntrySchema>;

export interface NewPaymentEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** When set, form is for publication flow: category, toEntity, transaction image URLs */
  category?: 'publication_sc_hq' | 'publication_br_sc';
  toEntityLabel?: string;
  defaultEntityType?: 'branch' | 'subcentre' | 'hq';
}

export const NewPaymentEntryModal = ({
  isOpen,
  onClose,
  onSuccess,
  category,
  toEntityLabel = 'Recipient',
  defaultEntityType = 'branch',
}: NewPaymentEntryModalProps) => {
  const defaultToEntity = category === 'publication_sc_hq' ? 'hq' : category === 'publication_br_sc' ? 'subcentre' : undefined;

  const [userEntity, setUserEntity] = useState<{
    entityType?: 'branch' | 'subcentre' | 'hq';
    branchId?: number | string;
    subcentreId?: number | string;
    branchName?: string;
    subcentreName?: string;
  }>({});
  const [uploading1, setUploading1] = useState(false);
  const [uploading2, setUploading2] = useState(false);
  const [uploadedName1, setUploadedName1] = useState<string | null>(null);
  const [uploadedName2, setUploadedName2] = useState<string | null>(null);

  const methods = useForm<PaymentEntryFormValues>({
    resolver: zodResolver(paymentLedgerEntrySchema),
    defaultValues: {
      entityType: defaultEntityType,
      entityBranchId: undefined,
      entitySubcentreId: undefined,
      amount: 0,
      paymentType: 'payment_in',
      ledgerDate: new Date().toISOString().slice(0, 10),
      description: '',
      category: category ?? undefined,
      toEntityType: defaultToEntity ?? undefined,
      toSubcentreId: undefined,
      transactionImageUrl: '',
      transactionImageUrl2: '',
    },
    mode: 'onChange',
  });

  const { handleSubmit, reset, watch, setValue, formState: { isSubmitting } } = methods;
  const entityType = watch('entityType');
  const toEntityType = watch('toEntityType');
  const toSubcentreId = watch('toSubcentreId');

  const [subcentreSearch, setSubcentreSearch] = useState('');
  const subcentresScroll = useDirectorySubcentresInfiniteScroll({
    enabled: isOpen && toEntityType === 'subcentre',
    search: subcentreSearch,
  });
  const subcentreAutocompleteOptions = mapSubcentresToAutocompleteOptions(subcentresScroll.data);

  useEffect(() => {
    if (!isOpen) return;
    authApi.getCurrentUser().then((u) => {
      const et = (u.entityType ?? '').toLowerCase();
      const entityType: 'branch' | 'subcentre' | 'hq' | undefined =
        et === 'branch' || et === 'subcentre' || et === 'hq' ? et : undefined;
      const branchId = u.branchId ?? u.locationContext?.branchId ?? undefined;
      const subcentreId = u.subcentreId ?? u.locationContext?.subcentreId ?? undefined;
      const branchName = u.locationContext?.branchName ?? undefined;
      const subcentreName = u.locationContext?.subcentreName ?? undefined;
      setUserEntity({
        entityType: entityType ?? 'branch',
        branchId,
        subcentreId,
        branchName: branchName ?? undefined,
        subcentreName: subcentreName ?? undefined,
      });
    }).catch(() => {});
  }, [isOpen]);

  const fromDisplayLabel =
    userEntity.entityType === 'branch'
      ? userEntity.branchName ?? (userEntity.branchId != null ? `Branch #${userEntity.branchId}` : 'Branch')
      : userEntity.entityType === 'subcentre'
        ? userEntity.subcentreName ?? (userEntity.subcentreId != null ? `Subcentre #${userEntity.subcentreId}` : 'Subcentre')
        : 'HQ';

  const getInitialValues = useCallback((): PaymentEntryFormValues => {
    const entityType: 'branch' | 'subcentre' | 'hq' =
      userEntity.entityType === 'branch' || userEntity.entityType === 'subcentre' || userEntity.entityType === 'hq'
        ? userEntity.entityType
        : defaultEntityType;
    const entityBranchId = entityType === 'branch' ? (userEntity.branchId ?? undefined) : undefined;
    const entitySubcentreId = entityType === 'subcentre' ? (userEntity.subcentreId ?? undefined) : undefined;
    // When user is branch and form is for BR→SC (publication_br_sc), preselect the subcentre the branch is mapped to (from locationContext)
    const toSubcentreId =
      category === 'publication_br_sc' && userEntity.entityType === 'branch' && userEntity.subcentreId
        ? userEntity.subcentreId
        : undefined;
    return {
      entityType,
      entityBranchId,
      entitySubcentreId,
      amount: 0,
      paymentType: 'payment_in' as const,
      ledgerDate: new Date().toISOString().slice(0, 10),
      description: '',
      category: category ?? undefined,
      toEntityType: defaultToEntity ?? undefined,
      toSubcentreId,
      transactionImageUrl: '',
      transactionImageUrl2: '',
    };
  }, [userEntity.entityType, userEntity.branchId, userEntity.subcentreId, defaultEntityType, category, defaultToEntity]);

  useEffect(() => {
    if (!isOpen) {
      setUploadedName1(null);
      setUploadedName2(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && userEntity.entityType !== undefined) {
      reset(getInitialValues());
      setUploadedName1(null);
      setUploadedName2(null);
    }
  }, [isOpen, category, reset, getInitialValues, userEntity.entityType]);

  useEffect(() => {
    if (entityType !== 'subcentre') setValue('entitySubcentreId', undefined);
    if (entityType !== 'branch') setValue('entityBranchId', undefined);
  }, [entityType, setValue]);

  const handleFileUpload = async (field: 'transactionImageUrl' | 'transactionImageUrl2', file: File) => {
    if (field === 'transactionImageUrl') setUploading1(true);
    else setUploading2(true);
    try {
      const { path } = await catalogueApi.uploadImage(file);
      const url = getImageUrlFromPath(path);
      setValue(field, url, { shouldValidate: true, shouldDirty: true });
      if (field === 'transactionImageUrl') setUploadedName1(file.name);
      else setUploadedName2(file.name);
    } finally {
      if (field === 'transactionImageUrl') setUploading1(false);
      else setUploading2(false);
    }
  };

  const [showSaveConfirm, setShowSaveConfirm] = useState(false);

  const onSubmit = async (data: PaymentEntryFormValues) => {
    const payload: PaymentLedgerEntryCreate = {
      entityType: data.entityType,
      entityBranchId: data.entityType === 'branch' ? (data.entityBranchId ?? undefined) : undefined,
      entitySubcentreId: data.entityType === 'subcentre' ? (data.entitySubcentreId ?? undefined) : undefined,
      amount: data.amount,
      paymentType: data.paymentType,
      ledgerDate: new Date(data.ledgerDate).toISOString(),
      description: data.description || undefined,
      category: category ?? undefined,
      toEntityType: data.toEntityType || undefined,
      toSubcentreId: data.toSubcentreId ?? undefined,
      transactionImageUrl: data.transactionImageUrl || undefined,
      transactionImageUrl2: data.transactionImageUrl2 || undefined,
    };
    await createPaymentLedgerEntry(payload);
    setShowSaveConfirm(false);
    onSuccess();
  };

  const handleConfirm = () => setShowSaveConfirm(true);
  const handleSaveConfirm = () => handleSubmit(onSubmit)();

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="New payment entry"
        size="lg"
        footer={
          <ModalFooterButtons
            onCancel={onClose}
            onConfirm={handleConfirm}
            confirmLabel="Save"
            isLoading={isSubmitting}
            disabled={isSubmitting}
          />
        }
      >
        <Modal
          isOpen={showSaveConfirm}
          onClose={() => setShowSaveConfirm(false)}
          title="Confirm"
          size="sm"
          footer={
            <ModalFooterButtons
              onCancel={() => setShowSaveConfirm(false)}
              onConfirm={handleSaveConfirm}
              confirmLabel="Yes, Save"
              isLoading={isSubmitting}
            />
          }
        >
          <p className="mb-0">Are you sure you want to save this payment entry?</p>
        </Modal>
        <FormProvider {...methods}>
          <form onSubmit={(e) => { e.preventDefault(); handleConfirm(); }} className="row g-3">

            {/* Row 1: From · Date */}
            <div className="col-8">
              <label className="form-label small text-body-secondary mb-1">From</label>
              <div className="form-control form-control-sm bg-light text-body">
                {fromDisplayLabel}
              </div>
            </div>
            <div className="col-4">
              <FieldController
                name="ledgerDate"
                label="Date"
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                containerClassName="mb-0"
              />
            </div>

            {/* Row 2: Amount · Type */}
            <div className="col-6">
              <FieldController name="amount" label="Amount" type="number" required containerClassName="mb-0" />
            </div>
            <div className="col-6">
              <FieldController
                name="paymentType"
                label="Payment type"
                type="select"
                options={[...PAYMENT_TYPE_OPTIONS]}
                required
                containerClassName="mb-0"
              />
            </div>

            {/* Publication-only fields */}
            {category && (
              <>
                {/* Row 3: Images */}
                <div className="col-6">
                  <label className="form-label small text-body-secondary mb-1">Transaction image 1</label>
                  <FormControlInput
                    type="file"
                    accept="image/*"
                    disabled={uploading1}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload('transactionImageUrl', f);
                      e.target.value = '';
                    }}
                  />
                  {uploading1 && <span className="small text-muted mt-1 d-block">Uploading…</span>}
                  {uploadedName1 && !uploading1 && (
                    <span className="small text-success mt-1 d-block">✓ {uploadedName1}</span>
                  )}
                </div>
                <div className="col-6">
                  <label className="form-label small text-body-secondary mb-1">Transaction image 2</label>
                  <FormControlInput
                    type="file"
                    accept="image/*"
                    disabled={uploading2}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload('transactionImageUrl2', f);
                      e.target.value = '';
                    }}
                  />
                  {uploading2 && <span className="small text-muted mt-1 d-block">Uploading…</span>}
                  {uploadedName2 && !uploading2 && (
                    <span className="small text-success mt-1 d-block">✓ {uploadedName2}</span>
                  )}
                </div>

                {/* Row 4: To entity · To subcentre */}
                <div className="col-6">
                  <FieldController
                    name="toEntityType"
                    label={toEntityLabel}
                    type="select"
                    options={[...TO_ENTITY_TYPE_OPTIONS]}
                    placeholder="— Select —"
                    onChange={(v) => {
                      if (v !== 'subcentre') setValue('toSubcentreId', undefined);
                    }}
                    containerClassName="mb-0"
                  />
                </div>
                {toEntityType === 'subcentre' ? (
                  <div className="col-6">
                    <label className="form-label small text-body-secondary mb-1">To subcentre</label>
                    <Autocomplete
                      value={toSubcentreId != null && toSubcentreId !== '' ? String(toSubcentreId) : null}
                      onChange={(v) => {
                        setValue('toSubcentreId', v != null && v !== '' ? Number(v) : undefined, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }}
                      options={subcentreAutocompleteOptions}
                      placeholder="Search subcentre…"
                      containerClassName="mb-0 pl-field--autocomplete-inline"
                      loading={subcentresScroll.loading}
                      inputValue={subcentreSearch}
                      onInputChange={(v, reason) => {
                        if (reason === 'input' || reason === 'clear') setSubcentreSearch(v);
                      }}
                      infiniteScroll={toAutocompleteInfiniteScrollProps(subcentresScroll)}
                    />
                  </div>
                ) : (
                  <div className="col-6" />
                )}
              </>
            )}

            {/* Last row: Remark */}
            <div className="col-12">
              <FieldController
                name="description"
                label="Remark"
                type="text"
                placeholder="Optional"
                containerClassName="mb-0"
              />
            </div>

          </form>
        </FormProvider>
      </Modal>
    </>
  );
};
