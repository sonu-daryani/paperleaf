/**
 * Stock In – completed requisitions where we requested and receive the stuff.
 * Branch: we create req Branch→SC/HQ → when completed = stock in for branch (From = our branch).
 * Subcentre: we create req SC→HQ → when completed = stock in for SC (From = our subcentre).
 * HQ: vendor→HQ (direct stock in / vendor requisitions). Not SC→HQ (those are outbound for HQ).
 * (Requisitions where To = subcentre are sales by that subcentre to the branch, not stock in for subcentre.)
 */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRequisitions, type RequisitionResponse } from '../services/requisitionsApi';
import { REQUISITION_STATUS } from '../services/requisitionsApi';
import { authApi } from '../services/authApi';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { QuickSearchForm } from '../components/molecules/QuickSearchForm';
import { Button } from '../components/atoms/Button';
import { CloseButton } from '../components/atoms/CloseButton';
import { DirectStockInModal } from '../components/DirectStockInModal';
import { ROUTES } from '../utils/paths';
import { PageHeader } from '../components/page-layout';

function formatDate(s: string | undefined): string {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleDateString();
  } catch {
    return s;
  }
}

function fromLabel(req: RequisitionResponse): string {
  if (req.fromEntityType === 'branch' && req.fromBranchId != null) {
    return req.fromBranchName ? `${req.fromBranchName} (Branch)` : `Branch #${req.fromBranchId}`;
  }
  if (req.fromEntityType === 'subcentre' && req.fromSubcentreId != null) {
    return req.fromSubcentreName ? `${req.fromSubcentreName} (Subcentre)` : `Subcentre #${req.fromSubcentreId}`;
  }
  if (req.fromEntityType === 'vendor' && req.fromVendorId != null) {
    return req.fromVendorName ? `${req.fromVendorName} (Vendor)` : `Vendor #${req.fromVendorId}`;
  }
  return req.fromEntityType || '—';
}

function toLabel(req: RequisitionResponse): string {
  if (req.toEntityType === 'hq') return 'HQ';
  if (req.toEntityType === 'subcentre' && req.toSubcentreId != null) {
    return req.toSubcentreName ? `${req.toSubcentreName} (Subcentre)` : `Subcentre #${req.toSubcentreId}`;
  }
  return req.toEntityType || '—';
}

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export const StockInPage = () => {
  const [requisitions, setRequisitions] = useState<RequisitionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEntity, setUserEntity] = useState<{
    entityType: 'branch' | 'subcentre' | 'hq';
    branchId?: number;
    subcentreId?: number;
  } | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [directStockInOpen, setDirectStockInOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    authApi.getCurrentUser().then((u) => {
      const et = (u.entityType ?? (u as { entity_type?: string })?.entity_type ?? '').toString().toLowerCase();
      const entityType: 'branch' | 'subcentre' | 'hq' =
        et === 'branch' || et === 'subcentre' || et === 'hq' ? et : 'hq';
      const branchId = (u as { branchId?: number })?.branchId;
      const subcentreId = (u as { subcentreId?: number })?.subcentreId;
      setUserEntity({ entityType, branchId, subcentreId });
    }).catch(() => setUserEntity(null));
  }, []);

  const load = useCallback(async () => {
    if (!userEntity) return;
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof getRequisitions>[0] = {
        status: REQUISITION_STATUS.COMPLETED,
        page,
        limit: pageSize,
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      };
      // Stock In = completed requisitions where WE requested (we get the stuff).
      // Branch: we create req Branch→SC/HQ → stock in for branch. Filter: From = our branch.
      // Subcentre: we create req SC→HQ → stock in for SC. Filter: From = our subcentre.
      // HQ: vendor→HQ only (HQ receives from vendors, not from SC/Branch requisitions).
      if (userEntity.entityType === 'hq') {
        params.from_entity_type = 'vendor';
        params.to_entity_type = 'hq';
      } else if (userEntity.entityType === 'subcentre' && userEntity.subcentreId != null) {
        params.from_subcentre_id = userEntity.subcentreId;
      } else if (userEntity.entityType === 'branch' && userEntity.branchId != null) {
        params.from_branch_id = userEntity.branchId;
      }
      const res = await getRequisitions(params);
      setRequisitions(res.items ?? []);
      setTotal(res.total ?? 0);
      setTotalPages(res.total_pages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load stock in');
      setRequisitions([]);
    } finally {
      setLoading(false);
    }
  }, [userEntity, page, pageSize, searchQuery]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const totalAmount = (req: RequisitionResponse): number => {
    if (!req.items?.length) return 0;
    return req.items.reduce((sum, it) => sum + (it.unitPrice ?? 0) * it.quantity, 0) + (req.adjustment ?? 0);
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
      minWidth: '110px',
      render: (req) => (
        <Button
          type="button"
          variant="table-link"
          onClick={() => navigate(ROUTES.DETAILS(String(req.id)))}
        >
          {req.invoiceNum ?? `#${req.id}`}
        </Button>
      ),
    },
    { key: 'from', label: 'From', minWidth: '140px', render: (req) => fromLabel(req) },
    { key: 'to', label: 'To', minWidth: '140px', render: (req) => toLabel(req) },
    {
      key: 'amount',
      label: 'Amount (INR)',
      minWidth: '110px',
      render: (req) => totalAmount(req).toLocaleString('en-IN', { minimumFractionDigits: 2 }),
    },
    {
      key: 'receivedAckAt',
      label: 'Completed',
      minWidth: '110px',
      render: (req) => formatDate(req.receivedAckAt ?? req.deliveredAt ?? req.updatedAt),
    },
    { key: 'status', label: 'Status', minWidth: '100px', render: () => <span className="badge bg-success">Completed</span> },
  ];

  if (userEntity === null) {
    return (
      <div className="container px-2 px-md-3">
        <p className="text-muted">Loading...</p>
      </div>
    );
  }

  return (
    <div className="container px-2 px-md-3">
      <PageHeader
        className="mb-3"
        title="Stock In"
        subtitle={
          <>
            Completed requisitions (stock received) for your entity. Click a requisition to view details.
            {userEntity?.entityType === 'hq' && ' HQ can also record direct stock in from a vendor (no acknowledge flow).'}
          </>
        }
        actions={
          userEntity?.entityType === 'hq' ? (
            <Button variant="primary" onClick={() => setDirectStockInOpen(true)}>
              Direct stock in
            </Button>
          ) : undefined
        }
      />

      <div className="pl-page-filters">
        <QuickSearchForm
          id="stockin-search"
          placeholder="Reference or invoice #"
          value={searchInput}
          onChange={setSearchInput}
          onSearch={() => { setSearchQuery(searchInput); setPage(1); }}
          showClear={Boolean(searchQuery)}
          onClear={() => { setSearchInput(''); setSearchQuery(''); setPage(1); }}
          inputStyle={{ maxWidth: 220 }}
        />
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <CloseButton onClick={() => setError(null)} />
        </div>
      )}

      <div className="card">
        <div className="card-body px-2 py-3">
          <DataTable<RequisitionResponse>
            data={requisitions}
            columns={columns}
            isLoading={loading}
            emptyMessage="No completed requisitions (stock in) yet."
            keyExtractor={(req) => String(req.id)}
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

      <DirectStockInModal
        isOpen={directStockInOpen}
        onClose={() => setDirectStockInOpen(false)}
        onSuccess={load}
      />
    </div>
  );
};
