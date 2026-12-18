import { useEffect, useState, useCallback } from 'react';
import {
  getRequisitionById,
  getRecipientAvailableStock,
  updateRequisition,
  markRequisitionDelivered,
  type RequisitionResponse,
  type RequisitionItemResponse,
  REQUISITION_STATUS,
} from '../services/requisitionsApi';
import {
  parseInsufficientStockFromApiError,
  type InsufficientStockItem,
} from '../utils/apiError';
import {
  getRequisitionStatusBadgeClass,
  getRequisitionStatusLabel,
} from '../utils/requisitionStatus';
import { authApi, type UserResponse } from '../services/authApi';
import { getUserSubcentreIds, isHqUserProfile } from '../utils/userEntity';
import { catalogueApi, type Product } from '../services/catalogueApi';
import { Button } from './atoms/Button';
import { CloseButton } from './atoms/CloseButton';
import { Modal, ModalFooterButtons } from './molecules/Modal';
import { FieldController } from './molecules/FieldController';
import { ProductEntriesTable, type ProductEntryRow } from './ProductEntriesTable';

type EditItem = { productId: number; quantity: number; unitPrice?: number };

export interface RequisitionEditModalProps {
  isOpen: boolean;
  requisitionId: number | null;
  onClose: () => void;
  /** Called after status-changing actions (e.g. mark delivered), not after save-only */
  onSaved?: () => void;
}

export const RequisitionEditModal = ({
  isOpen,
  requisitionId,
  onClose,
  onSaved,
}: RequisitionEditModalProps) => {
  const [req, setReq] = useState<RequisitionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [ackLoading, setAckLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [markDeliverConfirmOpen, setMarkDeliverConfirmOpen] = useState(false);
  const [me, setMe] = useState<UserResponse | null>(null);
  const [userContext, setUserContext] = useState<{
    subcentreIds?: number[];
  }>({});
  const [remarks, setRemarks] = useState('');
  const [adjustment, setAdjustment] = useState(0);
  const [items, setItems] = useState<EditItem[]>([]);
  const [productMap, setProductMap] = useState<Record<number, Product>>({});
  const [insufficientItems, setInsufficientItems] = useState<InsufficientStockItem[]>([]);
  const [availableStock, setAvailableStock] = useState<Record<number, number>>({});

  const actionBusy = saveLoading || ackLoading;
  const disableClose = loading || actionBusy;

  const resetTransientState = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
    setInsufficientItems([]);
    setMarkDeliverConfirmOpen(false);
  }, []);

  const handleClose = useCallback(() => {
    if (disableClose) return;
    resetTransientState();
    onClose();
  }, [disableClose, onClose, resetTransientState]);

  const fetchProductsForItems = useCallback(async (itemList: EditItem[]) => {
    const ids = [...new Set(itemList.map((it) => it.productId).filter(Boolean))] as number[];
    if (ids.length === 0) {
      setProductMap({});
      return;
    }
    const results = await Promise.allSettled(ids.map((id) => catalogueApi.getProduct(String(id))));
    const map: Record<number, Product> = {};
    results.forEach((res, i) => {
      if (res.status === 'fulfilled' && ids[i]) map[ids[i]] = res.value;
    });
    setProductMap((prev) => ({ ...prev, ...map }));
  }, []);

  const load = useCallback(async () => {
    if (!requisitionId || !isOpen) return;
    setLoading(true);
    setError(null);
    try {
      const r = await getRequisitionById(requisitionId);
      setReq(r);
      setRemarks(r.remarks ?? '');
      const itemList = (r.items ?? []).map((it: RequisitionItemResponse) => ({
        productId: it.productId,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
      }));
      setItems(itemList);
      await fetchProductsForItems(itemList);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load requisition');
      setReq(null);
    } finally {
      setLoading(false);
    }
  }, [requisitionId, isOpen, fetchProductsForItems]);

  useEffect(() => {
    authApi.getCurrentUser().then((u) => {
      setMe(u);
      setUserContext({ subcentreIds: getUserSubcentreIds(u) });
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (isOpen && requisitionId) {
      resetTransientState();
      load();
    } else {
      setReq(null);
      setProductMap({});
      setAvailableStock({});
      resetTransientState();
    }
  }, [isOpen, requisitionId, load, resetTransientState]);

  const getAvailableForProduct = useCallback(
    (productId: number) => availableStock[productId] ?? 0,
    [availableStock]
  );

  const getQuantityMaxForRow = useCallback(
    (index: number, productId: number) => {
      if (!productId) return undefined;
      const total = getAvailableForProduct(productId);
      const usedElsewhere = items
        .filter((_, i) => i !== index)
        .filter((it) => it.productId === productId)
        .reduce((sum, it) => sum + (it.quantity || 0), 0);
      return Math.max(0, total - usedElsewhere);
    },
    [items, getAvailableForProduct]
  );

  const getQuantityErrorForRow = useCallback(
    (index: number, productId: number, quantity: number) => {
      if (!productId || quantity <= 0) return null;
      const max = getQuantityMaxForRow(index, productId);
      if (max == null) return null;
      if (quantity > max) {
        return max === 0
          ? 'No stock available for this product.'
          : `Quantity cannot exceed ${max} (available for this line).`;
      }
      return null;
    },
    [getQuantityMaxForRow]
  );

  /** Lines with qty 0 are omitted on save (removed from the requisition). */
  const buildPayloadItems = useCallback(() => {
    return items
      .filter((it) => it.productId > 0 && (it.quantity ?? 0) > 0)
      .map((it) => ({
        productId: it.productId,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
      }));
  }, [items]);

  const persistEdits = useCallback(async () => {
    if (!requisitionId) return;
    const payloadItems = buildPayloadItems();
    if (payloadItems.length === 0) {
      throw new Error('At least one line item with quantity greater than 0 is required.');
    }
    await updateRequisition(requisitionId, {
      remarks: remarks || undefined,
      adjustment,
      items: payloadItems,
    });
  }, [requisitionId, remarks, adjustment, buildPayloadItems]);

  const validateItemsAgainstStock = useCallback((): string | null => {
    const byProduct = new Map<number, number>();
    for (const it of items) {
      if (!it.productId || (it.quantity ?? 0) <= 0) continue;
      byProduct.set(it.productId, (byProduct.get(it.productId) ?? 0) + (it.quantity || 0));
    }
    const problems: string[] = [];
    for (const [pid, requested] of byProduct) {
      const available = getAvailableForProduct(pid);
      if (requested > available) {
        const name =
          productMap[pid]?.name ??
          insufficientItems.find((x) => x.product_id === pid)?.product_name ??
          `Product #${pid}`;
        problems.push(`${name}: requested ${requested}, available ${available}`);
      }
    }
    if (problems.length === 0) return null;
    return `Insufficient stock: ${problems.join('; ')}. Reduce quantities and try again.`;
  }, [items, getAvailableForProduct, productMap, insufficientItems]);

  const isRecipient = (r: RequisitionResponse): boolean => {
    if (r.toEntityType === 'subcentre' && r.toSubcentreId != null) {
      return (userContext.subcentreIds ?? []).includes(r.toSubcentreId);
    }
    if (r.toEntityType === 'hq') return isHqUserProfile(me);
    return false;
  };

  const addRow = () => {
    setItems((prev) => [...prev, { productId: 0, quantity: 1, unitPrice: undefined }]);
  };

  const removeRow = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof EditItem, value: number | undefined) => {
    setItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, [field]: value } : it))
    );
    if (field === 'productId' && value && !productMap[value]) {
      catalogueApi
        .getProduct(String(value))
        .then((p) => setProductMap((m) => ({ ...m, [p.integerId]: p })))
        .catch(() => {});
    }
    setSuccessMessage(null);
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!requisitionId || !req) return;
    const stockErr = validateItemsAgainstStock();
    if (stockErr) {
      setError(stockErr);
      setSuccessMessage(null);
      return;
    }
    setSaveLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await persistEdits();
      await load();
      setSuccessMessage('Changes saved. Status is unchanged.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaveLoading(false);
    }
  };

  const openMarkDeliverConfirm = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!requisitionId || !req) return;
    const stockErr = validateItemsAgainstStock();
    if (stockErr) {
      setError(stockErr);
      return;
    }
    setError(null);
    setMarkDeliverConfirmOpen(true);
  };

  const handleMarkDeliverConfirm = async () => {
    if (!requisitionId || !req) return;
    setAckLoading(true);
    setError(null);
    setInsufficientItems([]);
    setSuccessMessage(null);
    try {
      await persistEdits();
      await markRequisitionDelivered(requisitionId);
      setMarkDeliverConfirmOpen(false);
      resetTransientState();
      onSaved?.();
      onClose();
    } catch (err) {
      const insufficient = parseInsufficientStockFromApiError(err);
      if (insufficient) {
        setError(insufficient.message);
        setInsufficientItems(insufficient.insufficient_items);
        setMarkDeliverConfirmOpen(false);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to mark delivered');
      }
    } finally {
      setAckLoading(false);
    }
  };

  const canEdit = req?.status === REQUISITION_STATUS.PENDING_ACK_REQUEST_TO && req && isRecipient(req);

  useEffect(() => {
    if (!isOpen || !requisitionId || !req || !canEdit) {
      setAvailableStock({});
      return;
    }
    let cancelled = false;
    getRecipientAvailableStock(requisitionId)
      .then((stock) => {
        if (!cancelled) setAvailableStock(stock);
      })
      .catch(() => {
        if (!cancelled) setAvailableStock({});
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, requisitionId, req, canEdit]);

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        disableClose={disableClose}
        title={req ? `Edit Requisition (Invoice #${req.invoiceNum ?? req.id})` : 'Edit Requisition'}
        size="xl"
        footer={
          <div className="d-flex gap-2 flex-wrap justify-content-end">
            <Button
              variant="outline-secondary"
              size="small"
              onClick={handleClose}
              disabled={disableClose}
            >
              Close
            </Button>
            {canEdit && (
              <>
                <Button
                  variant="primary"
                  size="small"
                  disabled={disableClose}
                  onClick={handleSave}
                  isLoading={saveLoading}
                >
                  {saveLoading ? 'Saving…' : 'Save changes'}
                </Button>
                {req?.status === REQUISITION_STATUS.PENDING_ACK_REQUEST_TO && (
                  <Button
                    variant="success"
                    size="small"
                    disabled={disableClose}
                    onClick={openMarkDeliverConfirm}
                    isLoading={ackLoading}
                  >
                    Mark delivered
                  </Button>
                )}
              </>
            )}
          </div>
        }
      >
        <div className="position-relative">
          {actionBusy && (
            <div
              className="position-absolute top-0 start-0 end-0 bottom-0 d-flex align-items-center justify-content-center bg-white bg-opacity-75"
              style={{ zIndex: 10, minHeight: '12rem' }}
              aria-busy="true"
              aria-live="polite"
            >
              <div className="text-center">
                <div className="spinner-border text-primary mb-2" role="status">
                  <span className="visually-hidden">Working…</span>
                </div>
                <p className="mb-0 small text-muted">
                  {saveLoading ? 'Saving your changes…' : 'Marking as delivered…'}
                </p>
              </div>
            </div>
          )}

          {loading && !req ? (
            <div className="text-center py-4">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-2 mb-0 small text-muted">Loading requisition…</p>
            </div>
          ) : !req ? (
            <p className="text-muted mb-0">Requisition not found.</p>
          ) : (
            <>
              {successMessage && (
                <div className="alert alert-success alert-dismissible fade show mb-3">
                  <p className="mb-0">{successMessage}</p>
                  <CloseButton onClick={() => setSuccessMessage(null)} title="Dismiss" />
                </div>
              )}

              {error && (
                <div className="alert alert-danger alert-dismissible fade show mb-3">
                  <p className="mb-0">{error}</p>
                  {insufficientItems.length > 0 && (
                    <ul className="mb-0 mt-2 ps-3">
                      {insufficientItems.map((item, idx) => (
                        <li key={item.product_id ?? idx}>
                          <strong>{item.product_name}</strong>: requested {item.requested}, available {item.available}. Reduce quantity to {item.available} or less and try again.
                        </li>
                      ))}
                    </ul>
                  )}
                  {insufficientItems.length > 0 && (
                    <p className="mb-0 mt-2 small">Edit the quantities above and click &quot;Mark delivered&quot; again.</p>
                  )}
                  <CloseButton onClick={() => { setError(null); setInsufficientItems([]); }} title="Dismiss error" />
                </div>
              )}

              {req && isRecipient(req) && (
                <div className="mb-3">
                  <label className="form-label fw-semibold">Status</label>
                  <p className="form-control-plaintext mb-1">
                    <span className={getRequisitionStatusBadgeClass(req.status)}>
                      {getRequisitionStatusLabel(req.status)}
                    </span>
                  </p>
                  <small className="text-muted">
                    Set quantity to 0 to remove a line. Save changes updates items only and does not change status.
                    Mark delivered opens a confirmation and updates the status.
                  </small>
                </div>
              )}

              {canEdit && (
                <>
                  <div className="mb-3">
                    <FieldController
                      name="remarks"
                      label="Remarks"
                      type="textarea"
                      value={remarks}
                      onChange={(v) => {
                        setRemarks(String(v ?? ''));
                        setSuccessMessage(null);
                      }}
                    />
                  </div>
                  <div className="mb-3">
                    <FieldController
                      name="adjustment"
                      label="Adjustment (INR)"
                      type="number"
                      value={adjustment}
                      onChange={(v) => {
                        setAdjustment(v !== '' && v != null ? Number(v) : 0);
                        setSuccessMessage(null);
                      }}
                    />
                  </div>

                  <ProductEntriesTable
                    label="Items"
                    items={items as ProductEntryRow[]}
                    products={Object.values(productMap)}
                    productMap={productMap}
                    editable={true}
                    variant="full"
                    productInputType="number"
                    showFooter={true}
                    adjustment={adjustment}
                    onAdjustmentChange={(v) => {
                      setAdjustment(v);
                      setSuccessMessage(null);
                    }}
                    onAddRow={addRow}
                    onRemoveRow={removeRow}
                    onUpdateRow={(idx, field, value) => {
                      updateItem(idx, field as keyof EditItem, value);
                      if (field === 'quantity' || field === 'productId') {
                        setError(null);
                        setInsufficientItems([]);
                      }
                    }}
                    showAvailableColumn={canEdit}
                    getAvailableQty={(pid) =>
                      pid > 0 ? getAvailableForProduct(pid) : undefined
                    }
                    getQuantityMax={getQuantityMaxForRow}
                    getQuantityError={getQuantityErrorForRow}
                    addRowLabel="Add row"
                    minRows={1}
                  />
                </>
              )}

              {req && !canEdit && (
                <p className="text-muted mb-0">You can only edit when status is Pending acknowledge (req to) and you are the recipient.</p>
              )}
            </>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={markDeliverConfirmOpen}
        onClose={() => {
          if (!ackLoading) setMarkDeliverConfirmOpen(false);
        }}
        disableClose={ackLoading}
        title="Confirm mark delivered"
        size="sm"
        footer={
          <ModalFooterButtons
            onCancel={() => setMarkDeliverConfirmOpen(false)}
            onConfirm={handleMarkDeliverConfirm}
            confirmLabel="Yes, mark delivered"
            confirmColor="success"
            isLoading={ackLoading}
            disabled={ackLoading}
          />
        }
      >
        <p className="mb-0">
          Save your current line items and mark this requisition as delivered? The status will change and the sender will need to acknowledge receipt.
        </p>
      </Modal>
    </>
  );
};
