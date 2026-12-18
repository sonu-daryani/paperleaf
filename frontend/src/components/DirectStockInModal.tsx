/**
 * HQ only: Direct Stock In – enter vendor + items, preview, then save as completed (no acknowledge flow).
 */
import { useState, useEffect, useCallback } from 'react';
import { getAllVendors, type Vendor } from '../services/vendorsApi';
import { catalogueApi, type Product } from '../services/catalogueApi';
import { createDirectStockInRequisition } from '../services/requisitionsApi';
import { Modal, ModalFooterButtons } from './molecules/Modal';
import { FieldController } from './molecules/FieldController';
import { Button } from './atoms/Button';
import { CloseButton } from './atoms/CloseButton';
import { ProductEntriesTable, type ProductEntryRow } from './ProductEntriesTable';

export interface DirectStockInItemRow {
  productId: number;
  quantity: number;
  unitPrice?: number;
}

export interface DirectStockInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const emptyRow: DirectStockInItemRow = { productId: 0, quantity: 1, unitPrice: undefined };

export const DirectStockInModal = ({
  isOpen,
  onClose,
  onSuccess,
}: DirectStockInModalProps) => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [vendorId, setVendorId] = useState<number | ''>('');
  const [items, setItems] = useState<DirectStockInItemRow[]>([{ ...emptyRow }]);
  const [adjustment, setAdjustment] = useState<number>(0);
  const [remarks, setRemarks] = useState<string>('');
  const [showPreview, setShowPreview] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOptions = useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);
    try {
      const [vList, pRes] = await Promise.all([
        getAllVendors(),
        catalogueApi.getProducts(undefined, false, 1, 500),
      ]);
      setVendors(vList);
      setProducts(pRes.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load options');
    } finally {
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) loadOptions();
  }, [isOpen, loadOptions]);

  const resetForm = useCallback(() => {
    setVendorId('');
    setItems([{ ...emptyRow }]);
    setAdjustment(0);
    setRemarks('');
    setShowPreview(false);
    setShowSaveConfirm(false);
    setError(null);
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [onClose, resetForm]);

  const addRow = () => {
    setItems((prev) => [...prev, { ...emptyRow }]);
  };

  const removeRow = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, field: keyof DirectStockInItemRow, value: number | undefined) => {
    setItems((prev) => {
      const next = [...prev];
      if (field === 'productId') next[index] = { ...next[index], productId: value ?? 0 };
      if (field === 'quantity') next[index] = { ...next[index], quantity: value ?? 0 };
      if (field === 'unitPrice') next[index] = { ...next[index], unitPrice: value };
      return next;
    });
  };

  const validItems = items.filter((r) => r.productId > 0 && r.quantity >= 1);
  const canPreview = vendorId !== '' && validItems.length > 0;

  const handlePreview = () => {
    setError(null);
    if (!canPreview) {
      setError('Please select a vendor and add at least one item with quantity ≥ 1.');
      return;
    }
    setShowPreview(true);
  };

  const getProduct = (productId: number): Product | undefined =>
    products.find((p) => Number(p.integerId) === Number(productId));

  const previewItems = validItems.map((row) => {
    const product = getProduct(row.productId);
    const unitPrice = row.unitPrice ?? product?.inr ?? 0;
    return {
      productId: row.productId,
      productName: product?.name ?? `Product #${row.productId}`,
      quantity: row.quantity,
      unitPrice,
      lineTotal: unitPrice * row.quantity,
    };
  });

  const subtotal = previewItems.reduce((sum, r) => sum + r.lineTotal, 0);
  const total = subtotal + adjustment;

  const doSave = async () => {
    if (vendorId === '' || validItems.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      await createDirectStockInRequisition({
        vendorId: Number(vendorId),
        items: validItems.map((r) => ({
          productId: r.productId,
          quantity: r.quantity,
          unitPrice: r.unitPrice,
        })),
        remarks: remarks.trim() || undefined,
        adjustment,
      });
      setShowSaveConfirm(false);
      setShowPreview(false);
      resetForm();
      onSuccess?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save direct stock in');
    } finally {
      setSaving(false);
    }
  };

  const vendorName = vendorId !== '' ? vendors.find((v) => v.id === Number(vendorId))?.name ?? `Vendor #${vendorId}` : '—';

  const vendorOptions = vendors.map((v) => ({ value: v.id, label: v.name }));

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={showPreview ? 'Preview direct stock in' : 'Direct stock in'}
        size="lg"
        footer={
          !showPreview ? (
            <ModalFooterButtons
              onCancel={handleClose}
              onConfirm={handlePreview}
              confirmLabel="Preview"
              disabled={!canPreview || loading}
            />
          ) : undefined
        }
      >
        {showPreview ? (
          <div className="direct-stock-in-preview">
            {error && (
              <div className="alert alert-danger alert-dismissible fade show mb-3">
                {error}
                <CloseButton onClick={() => setError(null)} />
              </div>
            )}
            <p className="mb-2"><strong>Vendor:</strong> {vendorName}</p>
            <div className="table-responsive mb-3">
              <table className="table table-sm table-bordered">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="text-end">Qty</th>
                    <th className="text-end">Unit price (INR)</th>
                    <th className="text-end">Line total (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  {previewItems.map((r, i) => (
                    <tr key={i}>
                      <td>{r.productName}</td>
                      <td className="text-end">{r.quantity}</td>
                      <td className="text-end">{r.unitPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      <td className="text-end">{r.lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {adjustment !== 0 && (
              <p className="mb-1"><strong>Adjustment (INR):</strong> {adjustment.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            )}
            <p className="mb-3"><strong>Total (INR):</strong> {total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            {remarks && <p className="mb-3 text-muted small">Remark: {remarks}</p>}
            <div className="d-flex gap-2 flex-wrap">
              <Button variant="secondary" onClick={() => setShowPreview(false)} disabled={saving}>
                Back
              </Button>
              <Button variant="primary" onClick={() => setShowSaveConfirm(true)} disabled={saving}>
                Save
              </Button>
            </div>
          </div>
        ) : (
          <div className="direct-stock-in-form">
            {loading && (
              <div className="text-center py-3 text-muted">Loading vendors and products…</div>
            )}
            {error && (
              <div className="alert alert-danger alert-dismissible fade show mb-3">
                {error}
                <CloseButton onClick={() => setError(null)} />
              </div>
            )}
            {!loading && (
              <>
                <div className="mb-3">
                  <FieldController
                    name="vendorId"
                    label="Vendor"
                    type="select"
                    options={vendorOptions}
                    placeholder="— Select vendor —"
                    value={vendorId === '' ? '' : vendorId}
                    onChange={(v) => setVendorId(v !== '' && v != null ? Number(v) : '')}
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label">Items</label>
                  <ProductEntriesTable
                    items={items as ProductEntryRow[]}
                    products={products}
                    editable={true}
                    variant="minimal"
                    showFooter={false}
                    onAddRow={addRow}
                    onRemoveRow={removeRow}
                    onUpdateRow={updateRow}
                    addRowLabel="Add row"
                    minRows={1}
                  />
                </div>
                <div className="mb-3">
                  <FieldController
                    name="adjustment"
                    label="Adjustment (INR)"
                    type="number"
                    value={adjustment}
                    onChange={(v) => setAdjustment(v !== '' && v != null ? parseFloat(String(v)) || 0 : 0)}
                  />
                </div>
                <div className="mb-3">
                  <FieldController
                    name="remarks"
                    label="Remark (optional)"
                    type="text"
                    placeholder="Optional"
                    value={remarks}
                    onChange={(v) => setRemarks(String(v ?? ''))}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showSaveConfirm}
        onClose={() => setShowSaveConfirm(false)}
        title="Confirm"
        size="sm"
        footer={
          <ModalFooterButtons
            onCancel={() => setShowSaveConfirm(false)}
            onConfirm={doSave}
            confirmLabel="Yes, Save"
            isLoading={saving}
          />
        }
      >
        <p className="mb-0">Are you sure you want to save this direct stock in? It will be recorded as completed.</p>
      </Modal>
    </>
  );
};
