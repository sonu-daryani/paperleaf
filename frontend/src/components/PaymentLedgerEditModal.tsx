import { useEffect, useState, useCallback } from 'react';
import {
  getPaymentLedgerEntry,
  updatePaymentLedgerEntry,
  type PaymentLedgerEntryResponse,
  type PaymentLedgerEntryUpdate,
} from '../services/paymentLedgerApi';
import { CloseButton } from './atoms/CloseButton';
import { Modal, ModalFooterButtons } from './molecules/Modal';
import { FieldController } from './molecules/FieldController';

const ENTITY_TYPE_OPTIONS = [
  { value: 'branch', label: 'Branch' },
  { value: 'subcentre', label: 'Subcentre' },
  { value: 'hq', label: 'HQ' },
];

const PAYMENT_TYPE_OPTIONS = [
  { value: 'payment_in', label: 'Payment in' },
  { value: 'payment_out', label: 'Payment out' },
  { value: 'adjustment', label: 'Adjustment' },
];

const TO_ENTITY_TYPE_OPTIONS = [
  { value: 'hq', label: 'HQ' },
  { value: 'subcentre', label: 'Subcentre' },
];

export interface PaymentLedgerEditModalProps {
  isOpen: boolean;
  entryId: number | null;
  onClose: () => void;
  onSaved?: () => void;
  /** When true, show category, toEntityType, toSubcentreId, and transaction image URL fields (publication flows). */
  showPublicationFields?: boolean;
}

export const PaymentLedgerEditModal = ({
  isOpen,
  entryId,
  onClose,
  onSaved,
  showPublicationFields = false,
}: PaymentLedgerEditModalProps) => {
  const [entry, setEntry] = useState<PaymentLedgerEntryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<PaymentLedgerEntryUpdate>({});
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);

  const load = useCallback(async () => {
    if (!entryId || !isOpen) return;
    setLoading(true);
    setError(null);
    try {
      const e = await getPaymentLedgerEntry(entryId);
      setEntry(e);
      const ledgerDate = e.ledgerDate?.slice(0, 10) ?? '';
      setForm({
        entityType: e.entityType,
        entityBranchId: e.entityBranchId,
        entitySubcentreId: e.entitySubcentreId,
        amount: e.amount,
        paymentType: e.paymentType,
        referenceType: e.referenceType,
        referenceId: e.referenceId,
        ledgerDate: ledgerDate ? `${ledgerDate}T00:00:00` : undefined,
        description: e.description ?? undefined,
        category: e.category ?? undefined,
        toEntityType: e.toEntityType ?? undefined,
        toSubcentreId: e.toSubcentreId ?? undefined,
        transactionImageUrl: e.transactionImageUrl ?? undefined,
        transactionImageUrl2: e.transactionImageUrl2 ?? undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load entry');
      setEntry(null);
    } finally {
      setLoading(false);
    }
  }, [entryId, isOpen]);

  useEffect(() => {
    if (isOpen && entryId) load();
    else {
      setEntry(null);
      setForm({});
      setError(null);
      setShowSaveConfirm(false);
    }
  }, [isOpen, entryId, load]);

  const handleSave = async () => {
    if (!entryId || entry?.status === 'acknowledged') return;
    setSaving(true);
    setError(null);
    try {
      const payload: PaymentLedgerEntryUpdate = {
        ...form,
        ledgerDate: form.ledgerDate ? new Date(form.ledgerDate).toISOString() : undefined,
      };
      await updatePaymentLedgerEntry(entryId, payload);
      setShowSaveConfirm(false);
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update entry');
    } finally {
      setSaving(false);
    }
  };

  const canEdit = entry != null && entry.status !== 'acknowledged';

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Edit payment entry"
        size="lg"
        footer={
          <ModalFooterButtons
            onCancel={onClose}
            onConfirm={() => setShowSaveConfirm(true)}
            confirmLabel="Save"
            isLoading={saving}
            disabled={!canEdit || loading}
          />
        }
      >
        <Modal
          isOpen={showSaveConfirm}
          onClose={() => setShowSaveConfirm(false)}
          title="Confirm save"
          size="sm"
          footer={
            <ModalFooterButtons
              onCancel={() => setShowSaveConfirm(false)}
              onConfirm={handleSave}
              confirmLabel="Yes, Save"
              isLoading={saving}
            />
          }
        >
          <p className="mb-0">Are you sure you want to save these changes?</p>
        </Modal>

        {loading && (
          <div className="text-center py-4">
            <span className="spinner-border spinner-border-sm text-primary" aria-hidden="true" />
            <span className="ms-2">Loading…</span>
          </div>
        )}
        {error && (
          <div className="alert alert-danger alert-dismissible fade show mb-3">
            {error}
            <CloseButton onClick={() => setError(null)} />
          </div>
        )}
        {!loading && entry && (
          <>
            {entry.status === 'acknowledged' && (
              <div className="alert alert-info mb-3">This entry has been acknowledged and cannot be edited.</div>
            )}
            <div className="row g-3">

              {/* Row 1: Entity · Amount */}
              <div className="col-6">
                <FieldController
                  name="entityType"
                  label="Entity"
                  type="select"
                  options={ENTITY_TYPE_OPTIONS}
                  value={form.entityType ?? ''}
                  onChange={(v) => setForm((f) => ({ ...f, entityType: String(v ?? '') }))}
                  disabled={!canEdit}
                  containerClassName="mb-0"
                />
              </div>
              <div className="col-6">
                <FieldController
                  name="amount"
                  label="Amount"
                  type="number"
                  value={form.amount ?? ''}
                  onChange={(v) => setForm((f) => ({ ...f, amount: v !== '' && v != null ? Number(v) : undefined }))}
                  disabled={!canEdit}
                  containerClassName="mb-0"
                />
              </div>

              {/* Row 2: Payment type · Date */}
              <div className="col-6">
                <FieldController
                  name="paymentType"
                  label="Payment type"
                  type="select"
                  options={PAYMENT_TYPE_OPTIONS}
                  value={form.paymentType ?? ''}
                  onChange={(v) => setForm((f) => ({ ...f, paymentType: String(v ?? '') }))}
                  disabled={!canEdit}
                  containerClassName="mb-0"
                />
              </div>
              <div className="col-6">
                <FieldController
                  name="ledgerDate"
                  label="Date"
                  type="date"
                  value={form.ledgerDate?.slice(0, 10) ?? ''}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(v) => setForm((f) => ({ ...f, ledgerDate: v ? `${v}T00:00:00` : undefined }))}
                  disabled={!canEdit}
                  containerClassName="mb-0"
                />
              </div>

              {/* Entity-specific ID fields */}
              {form.entityType === 'branch' && (
                <div className="col-6">
                  <FieldController
                    name="entityBranchId"
                    label="Branch ID"
                    type="number"
                    value={form.entityBranchId ?? ''}
                    onChange={(v) => setForm((f) => ({ ...f, entityBranchId: v !== '' && v != null ? Number(v) : undefined }))}
                    disabled={!canEdit}
                    containerClassName="mb-0"
                  />
                </div>
              )}
              {form.entityType === 'subcentre' && (
                <div className="col-6">
                  <FieldController
                    name="entitySubcentreId"
                    label="Subcentre ID"
                    type="number"
                    value={form.entitySubcentreId ?? ''}
                    onChange={(v) => setForm((f) => ({ ...f, entitySubcentreId: v !== '' && v != null ? Number(v) : undefined }))}
                    disabled={!canEdit}
                    containerClassName="mb-0"
                  />
                </div>
              )}

              {/* Publication fields */}
              {showPublicationFields && (
                <>
                  <div className="col-6">
                    <FieldController
                      name="transactionImageUrl"
                      label="Transaction image URL 1"
                      type="text"
                      placeholder="https://…"
                      value={form.transactionImageUrl ?? ''}
                      onChange={(v) => setForm((f) => ({ ...f, transactionImageUrl: String(v ?? '') || undefined }))}
                      disabled={!canEdit}
                      containerClassName="mb-0"
                    />
                  </div>
                  <div className="col-6">
                    <FieldController
                      name="transactionImageUrl2"
                      label="Transaction image URL 2"
                      type="text"
                      placeholder="https://…"
                      value={form.transactionImageUrl2 ?? ''}
                      onChange={(v) => setForm((f) => ({ ...f, transactionImageUrl2: String(v ?? '') || undefined }))}
                      disabled={!canEdit}
                      containerClassName="mb-0"
                    />
                  </div>
                  <div className="col-6">
                    <FieldController
                      name="toEntityType"
                      label="To (entity)"
                      type="select"
                      options={TO_ENTITY_TYPE_OPTIONS}
                      placeholder="—"
                      value={form.toEntityType ?? ''}
                      onChange={(v) => {
                        const val = String(v ?? '');
                        setForm((f) => ({
                          ...f,
                          toEntityType: val || undefined,
                          toSubcentreId: val === 'subcentre' ? f.toSubcentreId : undefined,
                        }));
                      }}
                      disabled={!canEdit}
                      containerClassName="mb-0"
                    />
                  </div>
                  {form.toEntityType === 'subcentre' ? (
                    <div className="col-6">
                      <FieldController
                        name="toSubcentreId"
                        label="To subcentre ID"
                        type="number"
                        value={form.toSubcentreId ?? ''}
                        onChange={(v) => setForm((f) => ({ ...f, toSubcentreId: v !== '' && v != null ? Number(v) : undefined }))}
                        disabled={!canEdit}
                        containerClassName="mb-0"
                      />
                    </div>
                  ) : (
                    <div className="col-6" />
                  )}
                </>
              )}

              {/* Last row: Description */}
              <div className="col-12">
                <FieldController
                  name="description"
                  label="Description"
                  type="text"
                  placeholder="Optional"
                  value={form.description ?? ''}
                  onChange={(v) => setForm((f) => ({ ...f, description: String(v ?? '') || undefined }))}
                  disabled={!canEdit}
                  containerClassName="mb-0"
                />
              </div>

            </div>
          </>
        )}
      </Modal>
    </>
  );
};
