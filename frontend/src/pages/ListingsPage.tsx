import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useUrlQueryState } from '../hooks/useUrlQueryState';
import {
  getRequisitions,
  getRequisitionById,
  acknowledgeReceive,
  type RequisitionResponse,
  REQUISITION_STATUS,
} from '../services/requisitionsApi';
import { authApi, type UserResponse } from '../services/authApi';
import { getUserBranchIds, getUserSubcentreIds, isHqUserProfile } from '../utils/userEntity';
import { getAllVendors, type Vendor } from '../services/vendorsApi';
import { catalogueApi, type Product } from '../services/catalogueApi';
import { Button } from '../components/atoms/Button';
import { TableIconButton } from '../components/molecules/TableRowActions';
import { CloseButton } from '../components/atoms/CloseButton';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { QuickSearchForm } from '../components/molecules/QuickSearchForm';
import { DirectoryEntityFilter } from '../components/molecules/DirectoryEntityFilter';
import { RequisitionEditModal } from '../components/RequisitionEditModal';
import { AcknowledgeReceiveModal } from '../components/AcknowledgeReceiveModal';
import {
  getRequisitionStatusBadgeClass,
  getRequisitionStatusLabel,
} from '../utils/requisitionStatus';
import { PageHeader } from '../components/page-layout';

function formatDate(s: string | undefined): string {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleDateString();
  } catch {
    return s;
  }
}

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export const ListingsPage = () => {
  const [requisitions, setRequisitions] = useState<RequisitionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userContext, setUserContext] = useState<{
    entityType?: string;
    branchId?: number;
    subcentreId?: number;
    branchIds?: number[];
    subcentreIds?: number[];
  }>({});
  const [me, setMe] = useState<UserResponse | null>(null);
  /** Directory id (UUID) or numeric PK string for API filter */
  const [filterSubcentreId, setFilterSubcentreId] = useUrlQueryState('subcentre_id');
  const [filterBranchId, setFilterBranchId] = useUrlQueryState('branch_id');
  const [filterVendorId, setFilterVendorId] = useState<string>('');
  const [vendorFilterOptions, setVendorFilterOptions] = useState<{ value: string; label: string }[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [editModalRequisitionId, setEditModalRequisitionId] = useState<number | null>(null);
  const [ackModalRequisitionId, setAckModalRequisitionId] = useState<number | null>(null);
  const [ackModalReq, setAckModalReq] = useState<RequisitionResponse | null>(null);
  const [ackModalProductMap, setAckModalProductMap] = useState<Record<number, Product>>({});
  const [ackModalLoading, setAckModalLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const flow = searchParams.get('flow') ?? '';
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const loadRequisitions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof getRequisitions>[0] = { page, limit: pageSize };
      if (flow === 'sc_hq') {
        params.from_entity_type = 'subcentre';
        params.to_entity_type = 'hq';
        if (filterSubcentreId.trim()) params.from_subcentre_id = filterSubcentreId.trim();
      } else if (flow === 'branch_sc') {
        params.from_entity_type = 'branch';
        params.to_entity_type = 'subcentre';
        if (filterBranchId.trim()) params.from_branch_id = filterBranchId.trim();
      } else if (flow === 'hq_vendor') {
        params.from_entity_type = 'vendor';
        params.to_entity_type = 'hq';
        if (filterVendorId.trim()) {
          const vid = parseInt(filterVendorId.trim(), 10);
          if (!Number.isNaN(vid)) params.from_vendor_id = vid;
        }
      }
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (statusFilter) params.status = statusFilter;
      const res = await getRequisitions(params);
      setRequisitions(res.items ?? []);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load requisitions');
      setRequisitions([]);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, flow, searchQuery, statusFilter, filterSubcentreId, filterBranchId, filterVendorId]);

  useEffect(() => {
    authApi.getCurrentUser().then((u) => {
      setMe(u);
      setUserContext({
        entityType: u.entityType,
        branchId: u.branchId ?? undefined,
        subcentreId: u.subcentreId ?? undefined,
        branchIds: getUserBranchIds(u),
        subcentreIds: getUserSubcentreIds(u),
      });
    }).catch(() => {});
  }, []);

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
    if (!me || flow !== 'branch_sc') return undefined;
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
    if (!me || flow !== 'branch_sc' || isHqUserProfile(me)) return undefined;
    const et = (me.entityType ?? '').toLowerCase();
    if ((et === 'subcentre' || et === 'multi') && me.subcentreId != null) {
      return me.subcentrePublicId ?? String(me.subcentreId);
    }
    return undefined;
  }, [me, flow]);

  /** Build vendor filter dropdown for Vendor→HQ (HQ–Vendor) list */
  useEffect(() => {
    if (flow !== 'hq_vendor' || !me || !isHqUserProfile(me)) return;
    getAllVendors()
      .then((items: Vendor[]) => {
        setVendorFilterOptions([
          { value: '', label: 'All vendors' },
          ...items.map((v) => ({
            value: String(v.id),
            label: v.name || v.code || String(v.id),
          })),
        ]);
      })
      .catch(() => setVendorFilterOptions([]));
  }, [flow, me]);

  useEffect(() => {
    setFilterSubcentreId('');
    setFilterBranchId('');
    setFilterVendorId('');
    setPage(1);
  }, [flow]);

  useEffect(() => {
    loadRequisitions();
  }, [loadRequisitions]);

  // Load full requisition + products when ack preview modal is opened
  useEffect(() => {
    if (!ackModalRequisitionId) {
      setAckModalReq(null);
      setAckModalProductMap({});
      return;
    }
    let cancelled = false;
    setAckModalLoading(true);
    setAckModalReq(null);
    setAckModalProductMap({});
    getRequisitionById(ackModalRequisitionId)
      .then((r) => {
        if (cancelled) return;
        setAckModalReq(r);
        if (!r.items?.length) {
          setAckModalLoading(false);
          return;
        }
        const ids = [...new Set(r.items.map((it) => it.productId).filter(Boolean))] as number[];
        return Promise.allSettled(ids.map((id) => catalogueApi.getProduct(id))).then((results) => {
          if (cancelled) return;
          const map: Record<number, Product> = {};
          results.forEach((res, i) => {
            if (res.status === 'fulfilled' && ids[i]) map[ids[i]] = res.value;
          });
          setAckModalProductMap(map);
          setAckModalLoading(false);
        });
      })
      .catch(() => {
        if (!cancelled) setAckModalLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ackModalRequisitionId]);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const isRecipient = (req: RequisitionResponse): boolean => {
    if (req.toEntityType === 'subcentre' && req.toSubcentreId != null) {
      return (userContext.subcentreIds ?? []).includes(req.toSubcentreId);
    }
    if (req.toEntityType === 'hq') return isHqUserProfile(me);
    return false;
  };

  const isRequester = (req: RequisitionResponse): boolean => {
    if (req.fromEntityType === 'branch' && req.fromBranchId != null) {
      return (userContext.branchIds ?? []).includes(req.fromBranchId);
    }
    if (req.fromEntityType === 'subcentre' && req.fromSubcentreId != null) {
      return (userContext.subcentreIds ?? []).includes(req.fromSubcentreId);
    }
    return false;
  };

  const handleAckReceiveConfirm = async () => {
    if (!ackModalRequisitionId) return;
    setActionLoading(ackModalRequisitionId);
    try {
      await acknowledgeReceive(ackModalRequisitionId);
      await loadRequisitions();
      setAckModalRequisitionId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Acknowledge receive failed');
    } finally {
      setActionLoading(null);
    }
  };

  const totalAmount = (req: RequisitionResponse): number => {
    if (!req.items?.length) return 0;
    return req.items.reduce((sum, it) => sum + (it.unitPrice ?? 0) * it.quantity, 0) + (req.adjustment ?? 0);
  };

  const fromLabel = (r: RequisitionResponse): string => {
    if (r.fromEntityType === 'branch' && r.fromBranchId != null) {
      return r.fromBranchName ? `${r.fromBranchName} (Branch)` : `Branch #${r.fromBranchId}`;
    }
    if (r.fromEntityType === 'subcentre' && r.fromSubcentreId != null) {
      return r.fromSubcentreName ? `${r.fromSubcentreName} (Subcentre)` : `Subcentre #${r.fromSubcentreId}`;
    }
    if (r.fromEntityType === 'vendor' && r.fromVendorId != null) {
      return r.fromVendorName ? `${r.fromVendorName} (Vendor)` : `Vendor #${r.fromVendorId}`;
    }
    return r.fromEntityType || '—';
  };
  const toLabel = (r: RequisitionResponse): string => {
    if (r.toEntityType === 'hq') return 'HQ';
    if (r.toEntityType === 'subcentre' && r.toSubcentreId != null) {
      return r.toSubcentreName ? `${r.toSubcentreName} (Subcentre)` : `Subcentre #${r.toSubcentreId}`;
    }
    return r.toEntityType || '—';
  };

  const columns: Column<RequisitionResponse>[] = [
    {
      key: 'reference',
      label: 'Reference',
      minWidth: '120px',
      render: (req) => <span>{req.reference ?? req.invoiceNum ?? `#${req.id}`}</span>,
    },
    {
      key: 'invoiceNum',
      label: 'Invoice #',
      minWidth: '100px',
      render: (req) => req.invoiceNum ?? '—',
    },
    {
      key: 'from',
      label: 'From',
      minWidth: '120px',
      render: (req) => fromLabel(req),
    },
    {
      key: 'to',
      label: 'To',
      minWidth: '120px',
      render: (req) => toLabel(req),
    },
    { key: 'createdAt', label: 'Date', minWidth: '100px', render: (req) => formatDate(req.createdAt) },
    {
      key: 'amount',
      label: 'Amount (INR)',
      minWidth: '110px',
      render: (req) => totalAmount(req).toLocaleString('en-IN', { minimumFractionDigits: 2 }),
    },
    {
      key: 'status',
      label: 'Status',
      minWidth: '140px',
      render: (req) => (
        <span className={getRequisitionStatusBadgeClass(req.status)}>
          {getRequisitionStatusLabel(req.status)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      minWidth: '140px',
      render: (req) => (
        <div className="flex gap-2 flex-wrap items-center">
          <TableIconButton
            iconClass="ti ti-eye"
            color="primary"
            iconSize="sm"
            onClick={() => navigate(`/details/${req.id}`)}
            aria-label="View details"
          />
          <TableIconButton
            iconClass="ti ti-printer"
            color="secondary"
            iconSize="sm"
            onClick={async () => {
              const { printRequisitionInvoicePdf } = await import('../utils/invoicePdf');
              printRequisitionInvoicePdf(req);
            }}
            aria-label="Print invoice"
          />
          {req.status === REQUISITION_STATUS.PENDING_ACK_REQUEST_TO && isRecipient(req) && (
            <TableIconButton
              iconClass="ti ti-edit"
              color="primary"
              iconSize="sm"
              onClick={() => setEditModalRequisitionId(req.id)}
              aria-label="Edit & acknowledge"
            />
          )}
          {req.status === REQUISITION_STATUS.PENDING_ACK_RECEIVE && isRequester(req) && (
            <Button
              variant="success"
              size="small"
              disabled={actionLoading === req.id}
              onClick={() => setAckModalRequisitionId(req.id)}
              title="Acknowledge receive → Completed"
              aria-label="Acknowledge receive"
              isLoading={actionLoading === req.id}
            >
              <i className="ti ti-circle-check" aria-hidden />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="container">
      <PageHeader
        className="mb-3"
        title={
          flow === 'sc_hq'
            ? 'Requisition Subcentre - HQ'
            : flow === 'branch_sc'
              ? 'Requisition Branch - Subcentre'
              : flow === 'hq_vendor'
                ? 'Requisition HQ - Vendor'
                : 'Manage Requisitions'
        }
        actions={
          (flow !== 'hq_vendor' || isHqUserProfile(me)) ? (
            <Button
              variant="contained"
              color="primary"
              size="medium"
              onClick={() => navigate(
                flow === 'hq_vendor' ? '/create-requisition?flow=hq_vendor' : '/create-requisition'
              )}
            >
              Create Requisition
            </Button>
          ) : undefined
        }
      />

      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          {error}
          <CloseButton onClick={() => setError(null)} />
        </div>
      )}

      <div className="pl-page-filters">
        <QuickSearchForm
          id="listings-search"
          placeholder="Reference or invoice #"
          value={searchInput}
          onChange={setSearchInput}
          onSearch={() => { setSearchQuery(searchInput); setPage(1); }}
          showClear={Boolean(searchQuery)}
          onClear={() => { setSearchInput(''); setSearchQuery(''); setPage(1); }}
          inputStyle={{ maxWidth: 200 }}
        />
        <div className="pl-inline-filter">
          <label htmlFor="listings-status" className="form-label">Status</label>
          <select
            id="listings-status"
            className="form-select pl-input pl-select"
            style={{ maxWidth: 200 }}
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="">All</option>
            <option value={REQUISITION_STATUS.PENDING_ACK_REQUEST_TO}>Pending ack (req to)</option>
            <option value={REQUISITION_STATUS.PENDING_ACK_RECEIVE}>Pending ack (receive)</option>
            <option value={REQUISITION_STATUS.COMPLETED}>Completed</option>
          </select>
        </div>
        {flow === 'sc_hq' && me && (
          <DirectoryEntityFilter
            id="listings-from-subcentre"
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
        {flow === 'branch_sc' && me && (
          <DirectoryEntityFilter
            id="listings-from-branch"
            kind="branch"
            label="From branch"
            allLabel={branchListSubCentreFilter ? 'All branches (my subcentre)' : 'All branches'}
            value={filterBranchId}
            onChange={(v) => { setFilterBranchId(v); setPage(1); }}
            disabled={(me.entityType ?? '').toLowerCase() === 'branch'}
            enabled={flow === 'branch_sc'}
            subCentreFilter={branchListSubCentreFilter}
            fixedOptions={branchFilterFixedOptions}
          />
        )}
        {flow === 'hq_vendor' && vendorFilterOptions.length > 0 && (
          <div className="pl-inline-filter">
            <label htmlFor="listings-from-vendor" className="form-label">
              From vendor
            </label>
            <select
              id="listings-from-vendor"
              className="form-select pl-input pl-select"
              style={{ maxWidth: 260 }}
              value={filterVendorId}
              onChange={(e) => {
                setFilterVendorId(e.target.value);
                setPage(1);
              }}
            >
              {vendorFilterOptions.map((o) => (
                <option key={o.value || '__all_vendor'} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-body">
            <DataTable<RequisitionResponse>
              data={requisitions}
              columns={columns}
              isLoading={loading}
              emptyMessage="No requisitions found."
              keyExtractor={(req) => req.id}
                            minTableWidth={900}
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

      <RequisitionEditModal
        isOpen={editModalRequisitionId != null}
        requisitionId={editModalRequisitionId}
        onClose={() => setEditModalRequisitionId(null)}
        onSaved={loadRequisitions}
      />

      <AcknowledgeReceiveModal
        isOpen={ackModalRequisitionId != null}
        onClose={() => setAckModalRequisitionId(null)}
        req={ackModalLoading ? null : ackModalReq}
        productMap={ackModalProductMap}
        onAcknowledge={handleAckReceiveConfirm}
        loading={actionLoading !== null}
      />
    </div>
  );
};
