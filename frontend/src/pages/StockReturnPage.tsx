/**
 * Stock Return – Branch/Subcentre create request with items; recipient acknowledges.
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useUrlQueryState } from '../hooks/useUrlQueryState';
import {
  getStockReturns,
  getStockReturnById,
  createStockReturn,
  acknowledgeStockReturn,
  getStockInByProduct,
  type StockReturnResponse,
  type StockReturnCreatePayload,
  STOCK_RETURN_STATUS,
} from '../services/stockReturnApi';
import { authApi, type UserResponse } from '../services/authApi';
import {
  getUserBranchIds,
  getUserSubcentreIds,
  isHqUserProfile,
} from '../utils/userEntity';
import { catalogueApi, type Product } from '../services/catalogueApi';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { DirectoryEntityFilter } from '../components/molecules/DirectoryEntityFilter';
import { PageHeader } from '../components/page-layout';
import { QuickSearchForm } from '../components/molecules/QuickSearchForm';
import { Button } from '../components/atoms/Button';
import { CloseButton } from '../components/atoms/CloseButton';
import { Modal, ModalFooterButtons } from '../components/molecules/Modal';
import { FieldController } from '../components/molecules/FieldController';
import { StockReturnDetailsContent } from '../components/StockReturnDetailsContent';
import { ProductEntriesTable, type ProductEntryRow } from '../components/ProductEntriesTable';

function formatDate(s: string | undefined): string {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleDateString();
  } catch {
    return s;
  }
}

function fromLabel(req: StockReturnResponse): string {
  if (req.fromEntityType === 'branch' && req.fromBranchId != null) {
    return req.fromBranchName ? `${req.fromBranchName} (Branch)` : `Branch #${req.fromBranchId}`;
  }
  if (req.fromEntityType === 'subcentre' && req.fromSubcentreId != null) {
    return req.fromSubcentreName ? `${req.fromSubcentreName} (Subcentre)` : `Subcentre #${req.fromSubcentreId}`;
  }
  return req.fromEntityType || '—';
}

function toLabel(req: StockReturnResponse): string {
  if (req.toEntityType === 'hq') return 'HQ';
  if (req.toEntityType === 'subcentre' && req.toSubcentreId != null) {
    return req.toSubcentreName ? `${req.toSubcentreName} (Subcentre)` : `Subcentre #${req.toSubcentreId}`;
  }
  return req.toEntityType || '—';
}

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

type StockReturnUserContext = {
  entityType: 'branch' | 'subcentre' | 'hq' | 'multi';
  branchId?: number;
  subcentreId?: number;
  branchIds: number[];
  subcentreIds: number[];
  /** Mirrors backend behaviour: any branch assignment → branch create flow first */
  createRole: 'branch' | 'subcentre';
};

export const StockReturnPage = () => {
  const [searchParams] = useSearchParams();
  const flow = searchParams.get('flow') ?? '';
  const [list, setList] = useState<StockReturnResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<UserResponse | null>(null);
  const [userEntity, setUserEntity] = useState<StockReturnUserContext | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [ackId, setAckId] = useState<number | null>(null);
  const [ackLoading, setAckLoading] = useState(false);
  const [ackConfirmId, setAckConfirmId] = useState<number | null>(null);
  const [previewReturnId, setPreviewReturnId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  /** Directory id (UUID) or numeric PK string for API filter */
  const [filterSubcentreId, setFilterSubcentreId] = useUrlQueryState('subcentre_id');
  const [filterBranchId, setFilterBranchId] = useUrlQueryState('branch_id');

  useEffect(() => {
    authApi.getCurrentUser().then((u) => {
      setMe(u);
      const etRaw = (u.entityType ?? (u as { entity_type?: string })?.entity_type ?? '').toString().toLowerCase();
      const entityType: StockReturnUserContext['entityType'] =
        etRaw === 'branch' || etRaw === 'subcentre' || etRaw === 'hq' || etRaw === 'multi'
          ? etRaw
          : 'hq';
      const branchIds = getUserBranchIds(u);
      const subcentreIds = getUserSubcentreIds(u);
      const createRole: 'branch' | 'subcentre' = branchIds.length > 0 ? 'branch' : 'subcentre';
      setUserEntity({
        entityType,
        branchId: u.branchId ?? undefined,
        subcentreId: u.subcentreId ?? undefined,
        branchIds,
        subcentreIds,
        createRole,
      });
    }).catch(() => {
      setMe(null);
      setUserEntity(null);
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof getStockReturns>[0] = { page, limit: pageSize };
      if (flow === 'br_sc') {
        params.from_entity_type = 'branch';
        params.to_entity_type = 'subcentre';
        if (filterBranchId.trim()) params.from_branch_id = filterBranchId.trim();
      } else if (flow === 'sc_hq') {
        params.from_entity_type = 'subcentre';
        params.to_entity_type = 'hq';
        if (filterSubcentreId.trim()) params.from_subcentre_id = filterSubcentreId.trim();
      }
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter) params.status = statusFilter;
      const res = await getStockReturns(params);
      setList(res.items ?? []);
      setTotal(res.total ?? 0);
      setTotalPages(res.total_pages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load stock returns');
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchQuery, statusFilter, flow, filterBranchId, filterSubcentreId]);

  const subcentreFilterFixedOptions = useMemo(() => {
    if (!me || flow !== 'sc_hq') return undefined;
    const et = (me.entityType ?? '').toLowerCase();
    if ((et === 'subcentre' || et === 'multi') && me.subcentreId != null) {
      return [{
        value: me.subcentrePublicId ?? String(me.subcentreId),
        label: me.locationContext?.subcentreName ?? 'My subcentre',
      }];
    }
    return undefined;
  }, [me, flow]);

  const branchFilterFixedOptions = useMemo(() => {
    if (!me || flow !== 'br_sc') return undefined;
    const et = (me.entityType ?? '').toLowerCase();
    if ((et === 'branch' || et === 'multi') && me.branchId != null) {
      return [{
        value: me.branchPublicId ?? String(me.branchId),
        label: me.locationContext?.branchName ?? 'My branch',
      }];
    }
    return undefined;
  }, [me, flow]);

  const branchListSubCentreFilter = useMemo(() => {
    if (!me || flow !== 'br_sc' || isHqUserProfile(me)) return undefined;
    const et = (me.entityType ?? '').toLowerCase();
    if ((et === 'subcentre' || et === 'multi') && me.subcentreId != null) {
      return me.subcentrePublicId ?? String(me.subcentreId);
    }
    return undefined;
  }, [me, flow]);

  useEffect(() => {
    setFilterSubcentreId('');
    setFilterBranchId('');
    setPage(1);
  }, [flow]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const isRecipient = useCallback(
    (req: StockReturnResponse): boolean => {
      if (!userEntity) return false;
      if (req.toEntityType === 'hq') return isHqUserProfile(me);
      if (req.toEntityType === 'subcentre' && req.toSubcentreId != null) {
        return userEntity.subcentreIds.includes(req.toSubcentreId);
      }
      return false;
    },
    [userEntity, me]
  );

  const handleAckIconClick = useCallback((r: StockReturnResponse) => {
    setPreviewReturnId(r.id);
  }, []);

  const handlePreviewAcknowledge = useCallback((id: number) => {
    setPreviewReturnId(null);
    setAckConfirmId(id);
  }, []);

  const handleAckConfirm = useCallback(async () => {
    if (ackConfirmId == null) return;
    setAckId(ackConfirmId);
    setAckLoading(true);
    try {
      await acknowledgeStockReturn(ackConfirmId);
      setAckConfirmId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to acknowledge');
    } finally {
      setAckLoading(false);
      setAckId(null);
    }
  }, [ackConfirmId, load]);

  const totalQty = (r: StockReturnResponse): number => {
    if (!r.items?.length) return 0;
    return r.items.reduce((sum, it) => sum + it.quantity, 0);
  };

  const columns: Column<StockReturnResponse>[] = [
    {
      key: 'reference',
      label: 'Reference',
      minWidth: '140px',
      render: (r) => <span>{r.reference ?? `#${r.id}`}</span>,
    },
    {
      key: 'invoice',
      label: 'Invoice #',
      minWidth: '110px',
      render: (r) => <span>{r.invoiceNum ?? '—'}</span>,
    },
    { key: 'from', label: 'From', minWidth: '140px', render: (r) => fromLabel(r) },
    { key: 'to', label: 'To', minWidth: '140px', render: (r) => toLabel(r) },
    {
      key: 'totalQty',
      label: 'Total qty',
      minWidth: '90px',
      render: (r) => totalQty(r).toLocaleString(),
    },
    {
      key: 'amount',
      label: 'Amount (INR)',
      minWidth: '110px',
      render: (r) => (r.amount != null ? Number(r.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      minWidth: '100px',
      render: (r) => {
        const done = r.status === STOCK_RETURN_STATUS.ACKNOWLEDGED;
        return (
          <span className={`badge ${done ? 'bg-success' : 'bg-warning text-dark'}`}>
            {done ? 'Acknowledged' : 'Pending'}
          </span>
        );
      },
    },
    { key: 'createdAt', label: 'Created', minWidth: '100px', render: (r) => formatDate(r.createdAt) },
    {
      key: 'actions',
      label: 'Actions',
      minWidth: '80px',
      render: (r) => {
        if (r.status !== STOCK_RETURN_STATUS.PENDING_ACK || !isRecipient(r)) return null;
        const waitingOnThisRow = ackLoading && ackId === r.id;
        return (
          <Button
            type="button"
            variant="primary"
            size="small"
            isLoading={waitingOnThisRow}
            spinnerOnly={waitingOnThisRow}
            onClick={() => handleAckIconClick(r)}
            title="View details and acknowledge"
            aria-label="Acknowledge"
          >
            <i className="ti ti-circle-check" aria-hidden />
          </Button>
        );
      },
    },
  ];

  const pageTitle = useMemo(() => {
    if (flow === 'br_sc') return 'Stock Return (BR - SC)';
    if (flow === 'sc_hq') return 'Stock Return (SC - HQ)';
    return 'Stock Return';
  }, [flow]);

  const canCreate = useMemo(() => {
    if (!userEntity) return false;
    if (flow === 'br_sc') return userEntity.branchIds.length > 0;
    if (flow === 'sc_hq') return userEntity.subcentreIds.length > 0 && userEntity.branchIds.length === 0;
    return userEntity.branchIds.length > 0 || userEntity.subcentreIds.length > 0;
  }, [userEntity, flow]);

  const pageDescription = useMemo(() => {
    if (flow === 'br_sc') {
      return 'Branch returns stock to its parent Subcentre. Subcentre users acknowledge requests.';
    }
    if (flow === 'sc_hq') {
      return 'Subcentre returns stock to HQ. HQ users acknowledge requests.';
    }
    return 'Create a stock return request with items. Recipient (Subcentre or HQ) can acknowledge.';
  }, [flow]);

  return (
    <div className="container px-2 px-md-3">
      <PageHeader
        className="mb-3"
        title={pageTitle}
        subtitle={pageDescription}
        actions={
          canCreate ? (
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Create request
            </Button>
          ) : undefined
        }
      />

      <div className="pl-page-filters">
        <QuickSearchForm
          id="stockreturn-search"
          placeholder="Reference or invoice #"
          value={searchInput}
          onChange={setSearchInput}
          onSearch={() => { setSearchQuery(searchInput); setPage(1); }}
          showClear={Boolean(searchQuery)}
          onClear={() => { setSearchInput(''); setSearchQuery(''); setPage(1); }}
          inputStyle={{ maxWidth: 200 }}
        />
        <div className="pl-inline-filter">
          <label htmlFor="stockreturn-status" className="form-label">Status</label>
          <select
            id="stockreturn-status"
            className="form-select pl-input pl-select"
            style={{ maxWidth: 160 }}
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="">All</option>
            <option value={STOCK_RETURN_STATUS.PENDING_ACK}>Pending</option>
            <option value={STOCK_RETURN_STATUS.ACKNOWLEDGED}>Acknowledged</option>
          </select>
        </div>
        {flow === 'sc_hq' && me && (
          <DirectoryEntityFilter
            id="stockreturn-from-subcentre"
            kind="subcentre"
            label="From subcentre"
            allLabel="All subcentres"
            value={filterSubcentreId}
            onChange={(v) => { setFilterSubcentreId(v); setPage(1); }}
            disabled={(me.entityType ?? '').toLowerCase() === 'subcentre'}
            enabled={flow === 'sc_hq'}
            fixedOptions={subcentreFilterFixedOptions}
          />
        )}
        {flow === 'br_sc' && me && (
          <DirectoryEntityFilter
            id="stockreturn-from-branch"
            kind="branch"
            label="From branch"
            allLabel={branchListSubCentreFilter ? 'All branches (my subcentre)' : 'All branches'}
            value={filterBranchId}
            onChange={(v) => { setFilterBranchId(v); setPage(1); }}
            disabled={(me.entityType ?? '').toLowerCase() === 'branch'}
            enabled={flow === 'br_sc'}
            subCentreFilter={branchListSubCentreFilter}
            fixedOptions={branchFilterFixedOptions}
          />
        )}
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <CloseButton onClick={() => setError(null)} />
        </div>
      )}

      <div className="card">
        <div className="card-body px-2 py-3">
          <DataTable<StockReturnResponse>
            data={list}
            columns={columns}
            isLoading={loading}
            emptyMessage="No stock return requests yet."
            keyExtractor={(r) => String(r.id)}
                        minTableWidth={500}
            pagination={{
              currentPage: page,
              totalPages,
              totalItems: total,
              pageSize,
              onPageChange: setPage,
              onPageSizeChange: handlePageSizeChange,
              pageSizeOptions: PAGE_SIZE_OPTIONS,
            }}
          />
        </div>
      </div>

      {createOpen && (
        <CreateStockReturnModal
          userEntity={userEntity!}
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false);
            load();
          }}
        />
      )}

      {previewReturnId != null && (
        <StockReturnPreviewModal
          stockReturnId={previewReturnId}
          onClose={() => setPreviewReturnId(null)}
          onAcknowledge={handlePreviewAcknowledge}
        />
      )}

      <Modal
        isOpen={ackConfirmId != null}
        onClose={() => setAckConfirmId(null)}
        title="Confirm acknowledge"
        size="sm"
        footer={
          <ModalFooterButtons
            onCancel={() => setAckConfirmId(null)}
            onConfirm={handleAckConfirm}
            confirmLabel="Yes, Acknowledge"
            isLoading={ackLoading}
          />
        }
      >
        <p className="mb-0">Are you sure you want to acknowledge this stock return? The status will be updated to Acknowledged.</p>
      </Modal>
    </div>
  );
};

/** Preview modal: show full stock return details (reusable details component), then Acknowledge opens confirm. */
interface StockReturnPreviewModalProps {
  stockReturnId: number;
  onClose: () => void;
  onAcknowledge: (id: number) => void;
}

function StockReturnPreviewModal({
  stockReturnId,
  onClose,
  onAcknowledge,
}: StockReturnPreviewModalProps) {
  const [detail, setDetail] = useState<StockReturnResponse | null>(null);
  const [productMap, setProductMap] = useState<Record<number, Product>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getStockReturnById(stockReturnId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [stockReturnId]);

  useEffect(() => {
    if (!detail?.items?.length) {
      setProductMap({});
      return;
    }
    const ids = [...new Set(detail.items.map((it) => it.productId).filter(Boolean))] as number[];
    if (ids.length === 0) {
      setProductMap({});
      return;
    }
    Promise.allSettled(ids.map((id) => catalogueApi.getProduct(String(id)))).then((results) => {
      const map: Record<number, Product> = {};
      results.forEach((res, i) => {
        if (res.status === 'fulfilled' && ids[i]) map[ids[i]] = res.value;
      });
      setProductMap(map);
    });
  }, [detail?.id, detail?.items]);

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={detail ? `Stock return — ${detail.reference ?? `#${detail.id}`}` : 'Stock return'}
      size="lg"
      footer={
        <div className="d-flex gap-2 flex-wrap justify-content-end">
          <Button variant="outline-secondary" size="small" onClick={onClose}>
            Close
          </Button>
          {detail && (
            <Button
              variant="primary"
              size="small"
              onClick={() => onAcknowledge(detail.id)}
            >
              Acknowledge
            </Button>
          )}
        </div>
      }
    >
      {loading && (
        <div className="text-center py-4">
          <span className="spinner-border spinner-border-sm text-primary" aria-hidden />
          <span className="ms-2">Loading…</span>
        </div>
      )}
      {error && (
        <div className="alert alert-danger mb-0">
          {error}
        </div>
      )}
      {detail && !loading && (
        <StockReturnDetailsContent
          stockReturn={detail}
          productMap={Object.keys(productMap).length > 0 ? productMap : undefined}
          compact
        />
      )}
    </Modal>
  );
}

/** Row type for create stock return items (id for stable keys in DataTable) */
type CreateStockReturnRow = { id: string; productId: number; quantity: number };

interface CreateStockReturnModalProps {
  userEntity: StockReturnUserContext;
  onClose: () => void;
  onCreated: () => void;
}

function CreateStockReturnModal({ userEntity, onClose, onCreated }: CreateStockReturnModalProps) {
  const [remarks, setRemarks] = useState('');
  const [items, setItems] = useState<CreateStockReturnRow[]>(() => [{ id: `row-${Date.now()}`, productId: 0, quantity: 1 }]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stockInByProduct, setStockInByProduct] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showCreateConfirm, setShowCreateConfirm] = useState(false);

  useEffect(() => {
    catalogueApi.getProducts(undefined, false, 1, 500).then((res) => {
      setProducts(Array.isArray(res.items) ? res.items : []);
    }).catch(() => setProducts([]));
  }, []);

  useEffect(() => {
    if (userEntity.branchIds.length > 0 || userEntity.subcentreIds.length > 0) {
      getStockInByProduct().then(setStockInByProduct).catch(() => setStockInByProduct({}));
    }
  }, [userEntity.branchIds.length, userEntity.subcentreIds.length]);

  const addRow = () => setItems((prev) => [...prev, { id: `row-${Date.now()}`, productId: 0, quantity: 1 }]);
  const removeRow = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));
  const updateRow = (id: string, field: 'productId' | 'quantity', value: number) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      if (idx < 0) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const updateProductAndClampQty = (rowId: string, newProductId: number) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === rowId);
      if (idx < 0) return prev;
      const totalIn = newProductId ? (stockInByProduct[newProductId] ?? 0) : 0;
      const usedElsewhere = prev
        .filter((i) => i.id !== rowId && i.productId === newProductId)
        .reduce((sum, i) => sum + i.quantity, 0);
      const available = Math.max(0, totalIn - usedElsewhere);
      const next = [...prev];
      const currentQty = next[idx].quantity;
      next[idx] = {
        ...next[idx],
        productId: newProductId,
        quantity: newProductId ? (available <= 0 ? 0 : Math.min(currentQty, available)) : currentQty,
      };
      return next;
    });
  };

  /** Available stock for this row: stock in for product minus qty already in other rows for same product */
  const getAvailableForRow = useCallback((rowId: string, productId: number): number => {
    const totalIn = stockInByProduct[productId] ?? 0;
    const usedElsewhere = items
      .filter((i) => i.id !== rowId && i.productId === productId)
      .reduce((sum, i) => sum + i.quantity, 0);
    return Math.max(0, totalIn - usedElsewhere);
  }, [stockInByProduct, items]);

  const doCreate = async () => {
    const validItems = items.filter((i) => i.productId > 0 && i.quantity >= 1);
    if (validItems.length === 0) {
      setSubmitError('Add at least one item with product and quantity.');
      return;
    }
    const payload: StockReturnCreatePayload = {
      toEntityType: userEntity.createRole === 'branch' ? 'subcentre' : 'hq',
      remarks: remarks || undefined,
      items: validItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    };
    setLoading(true);
    setSubmitError(null);
    try {
      await createStockReturn(payload);
      setShowCreateConfirm(false);
      onCreated();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Failed to create');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.productId > 0 && i.quantity >= 1);
    if (validItems.length === 0) {
      setSubmitError('Add at least one item with product and quantity.');
      return;
    }
    setSubmitError(null);
    setShowCreateConfirm(true);
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Create stock return request"
      size="xl"
      footer={
        <div className="d-flex gap-2 flex-wrap justify-content-end">
          <Button variant="outline-secondary" size="small" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" size="small" disabled={loading} onClick={handleCreateClick} isLoading={loading}>
            Create
          </Button>
        </div>
      }
    >
      <Modal
        isOpen={showCreateConfirm}
        onClose={() => setShowCreateConfirm(false)}
        title="Confirm"
        size="sm"
        footer={
          <ModalFooterButtons
            onCancel={() => setShowCreateConfirm(false)}
            onConfirm={doCreate}
            confirmLabel="Yes, Create"
            isLoading={loading}
          />
        }
      >
        <p className="mb-0">Are you sure you want to create this stock return?</p>
      </Modal>
      {submitError && (
        <div className="alert alert-danger alert-dismissible fade show mb-3">
          {submitError}
          <CloseButton onClick={() => setSubmitError(null)} title="Dismiss error" />
        </div>
      )}

      {(userEntity.branchIds.length > 0 || userEntity.subcentreIds.length > 0) && (
        <div className="mb-3">
          <p className="form-control-plaintext text-muted small mb-0">
            {userEntity.createRole === 'branch'
              ? 'Return will be sent to your parent Subcentre.'
              : 'Return will be sent to HQ.'}
          </p>
        </div>
      )}

      <div className="mb-3">
        <FieldController
          name="remarks"
          label="Remarks"
          type="textarea"
          value={remarks}
          onChange={(v) => setRemarks(String(v ?? ''))}
        />
      </div>

      <label className="form-label">Items</label>
      <ProductEntriesTable
        items={items as ProductEntryRow[]}
        products={products}
        editable={true}
        variant="full"
        productInputType="select"
        showFooter={true}
        unitPriceEditable={false}
        onAddRow={addRow}
        onRemoveRow={(idx) => removeRow(items[idx].id)}
        onUpdateRow={(idx, field, value) => {
          const row = items[idx];
          if (field === 'productId') updateProductAndClampQty(row.id, value ?? 0);
          else if (field === 'quantity') updateRow(row.id, 'quantity', value ?? 0);
        }}
        getQuantityMax={(idx, productId) => getAvailableForRow(items[idx].id, productId)}
        addRowLabel="Add row"
        minRows={1}
        getRowKey={(row) => (row as { id: string }).id}
      />
    </Modal>
  );
}
