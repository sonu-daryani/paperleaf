/**
 * Shared publication payments list + create: single unified ledger filtered by category.
 * Used for "Publication Payments (SC - HQ)" and "Publication Payments (BR - SC)".
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useUrlQueryState } from '../hooks/useUrlQueryState';
import {
  getPaymentLedgerEntries,
  getPublicationPaymentTotals,
  acknowledgePaymentLedgerEntry,
  type PaymentLedgerEntryResponse,
  type PublicationPaymentTotalsResponse,
} from '../services/paymentLedgerApi';
import { ReportSummaryTotalsBar, type ReportSummaryTotalCard } from '../components/molecules/ReportSummaryTotalsBar';
import { formatSummaryAmount } from '../utils/reportSummaryTotals';
import { authApi, type UserResponse } from '../services/authApi';
import { DirectoryEntityFilter } from '../components/molecules/DirectoryEntityFilter';
import { getUserBranchIds, getUserSubcentreIds } from '../utils/userEntity';
import { usePermission } from '../hooks/usePermissions';
import { PageHeader } from '../components/page-layout';
import { PAYMENT_LEDGER_PERMISSIONS } from '../utils/permissions';
import { Button } from '../components/atoms/Button';
import { CloseButton } from '../components/atoms/CloseButton';
import { FormControlInput } from '../components/atoms/FormControlInput';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { Modal, ModalFooterButtons } from '../components/molecules/Modal';
import { PaymentLedgerEditModal } from '../components/PaymentLedgerEditModal';
import { NewPaymentEntryModal } from '../components/NewPaymentEntryModal';
import { paymentFromLabel, paymentToLabel } from '../utils/entityLabel';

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

export type PublicationPaymentsCategory = 'publication_sc_hq' | 'publication_br_sc';

interface PublicationPaymentsPageProps {
  category: PublicationPaymentsCategory;
  pageTitle: string;
  /** To entity label for create form (e.g. "HQ" for SC-HQ, "Subcentre" for BR-SC) */
  toEntityLabel?: string;
}

export const PublicationPaymentsPage = ({ category, pageTitle, toEntityLabel = 'Recipient' }: PublicationPaymentsPageProps) => {
  const [entries, setEntries] = useState<PaymentLedgerEntryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showNewEntryModal, setShowNewEntryModal] = useState(false);
  const [ackEntryId, setAckEntryId] = useState<number | null>(null);
  const [ackLoading, setAckLoading] = useState(false);
  const [editEntryId, setEditEntryId] = useState<number | null>(null);
  const [totals, setTotals] = useState<PublicationPaymentTotalsResponse | null>(null);
  const [totalsLoading, setTotalsLoading] = useState(true);
  const [userEntity, setUserEntity] = useState<{
    entityType: 'branch' | 'subcentre' | 'hq' | 'multi';
    branchId?: number | string;
    subcentreId?: number | string;
  } | null>(null);
  const [branchId, setBranchId] = useUrlQueryState('branch_id');
  const [subcentreId, setSubcentreId] = useUrlQueryState('subcentre_id');
  const [searchParams] = useSearchParams();
  const canUpdatePayment = usePermission(PAYMENT_LEDGER_PERMISSIONS.UPDATE);
  useEffect(() => {
    authApi.getCurrentUser().then((u: UserResponse) => {
      const et = (u.entityType ?? (u as { entity_type?: string })?.entity_type ?? '').toString().toLowerCase();
      let entityType: 'branch' | 'subcentre' | 'hq' | 'multi' =
        et === 'branch' || et === 'subcentre' || et === 'hq' || et === 'multi' ? et : 'hq';
      const branchIdFromUser = u.branchId ?? u.locationContext?.branchId ?? undefined;
      const subcentreIdFromUser = u.subcentreId ?? u.locationContext?.subcentreId ?? undefined;
      const hasB = getUserBranchIds(u).length > 0;
      const hasS = getUserSubcentreIds(u).length > 0;
      if (entityType === 'multi' || (hasB && hasS)) {
        entityType = 'multi';
      } else if (hasB && entityType !== 'hq') {
        entityType = 'branch';
      } else if (hasS && entityType !== 'hq') {
        entityType = 'subcentre';
      }
      setUserEntity({ entityType, branchId: branchIdFromUser, subcentreId: subcentreIdFromUser });
      if (
        (entityType === 'branch' || entityType === 'multi') &&
        branchIdFromUser != null &&
        !searchParams.has('branch_id')
      ) {
        setBranchId(String(branchIdFromUser));
      }
      if (entityType === 'subcentre' && subcentreIdFromUser != null && !searchParams.has('subcentre_id')) {
        setSubcentreId(String(subcentreIdFromUser));
      }
    }).catch(() => setUserEntity(null));
  }, [searchParams, setBranchId, setSubcentreId]);

  const canChangeFilter = userEntity?.entityType === 'hq';
  const subcentreFilterLabel = category === 'publication_br_sc' ? 'Subcentre (to)' : 'Subcentre (from)';

  const entityFilterParams = useMemo(() => {
    const params: {
      entity_branch_id?: string;
      entity_subcentre_id?: string;
      to_subcentre_id?: string;
    } = {};
    if (!userEntity) return params;

    if (userEntity.entityType === 'hq') {
      if (branchId !== '') params.entity_branch_id = branchId;
      if (subcentreId !== '') {
        if (category === 'publication_br_sc') params.to_subcentre_id = subcentreId;
        else params.entity_subcentre_id = subcentreId;
      }
      return params;
    }

    if (userEntity.entityType === 'branch' && userEntity.branchId != null) {
      params.entity_branch_id = String(userEntity.branchId);
    } else if (userEntity.entityType === 'branch' && branchId !== '') {
      params.entity_branch_id = branchId;
    }

    if (userEntity.entityType === 'subcentre' && userEntity.subcentreId != null) {
      const sid = String(userEntity.subcentreId);
      if (category === 'publication_br_sc') params.to_subcentre_id = sid;
      else params.entity_subcentre_id = sid;
    } else if (userEntity.entityType === 'subcentre' && subcentreId !== '') {
      if (category === 'publication_br_sc') params.to_subcentre_id = subcentreId;
      else params.entity_subcentre_id = subcentreId;
    }

    return params;
  }, [userEntity, branchId, subcentreId, category]);

  const canAcknowledge = useCallback(
    (entry: PaymentLedgerEntryResponse): boolean => {
      if (entry.status === 'acknowledged' || !userEntity) return false;
      const to = (entry.toEntityType ?? '').toLowerCase();
      if (to === 'hq') return userEntity.entityType === 'hq';
      if (to === 'subcentre' && entry.toSubcentreId != null) return userEntity.entityType === 'subcentre' && userEntity.subcentreId === entry.toSubcentreId;
      return false;
    },
    [userEntity]
  );

  const isHqUser = userEntity?.entityType === 'hq';
  const isScUserOnBrScPage = category === 'publication_br_sc' && userEntity?.entityType === 'subcentre';
  const showAddEdit = !isScUserOnBrScPage;

  const listParams = useMemo(() => {
    const params: Parameters<typeof getPaymentLedgerEntries>[0] = {
      page,
      limit: pageSize,
      category,
      payment_type: 'payment_out',
    };
    if (fromDate) params.from_date = fromDate;
    if (toDate) params.to_date = toDate;
    Object.assign(params, entityFilterParams);
    return params;
  }, [category, fromDate, toDate, page, pageSize, entityFilterParams]);

  const totalsParams = useMemo(
    () => ({
      category,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      ...entityFilterParams,
    }),
    [category, fromDate, toDate, entityFilterParams]
  );

  const loadTotals = useCallback(async () => {
    setTotalsLoading(true);
    try {
      const t = await getPublicationPaymentTotals(totalsParams);
      setTotals(t);
    } catch (e) {
      setTotals(null);
      setError((prev) => prev ?? (e instanceof Error ? e.message : 'Failed to load totals'));
    } finally {
      setTotalsLoading(false);
    }
  }, [totalsParams]);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getPaymentLedgerEntries(listParams);
      setEntries(res.items ?? []);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load entries');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [listParams]);

  const load = useCallback(async () => {
    await Promise.all([loadTotals(), loadEntries()]);
  }, [loadTotals, loadEntries]);

  useEffect(() => {
    loadTotals();
  }, [loadTotals]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const totalCards: ReportSummaryTotalCard[] = useMemo(() => {
    const t = totals ?? {
      received: 0,
      awaiting: 0,
      total: 0,
      receivedCount: 0,
      awaitingCount: 0,
      totalCount: 0,
    };
    return [
      {
        id: 'received',
        label: 'Total Received',
        primaryValue: `₹${formatSummaryAmount(t.received)}`,
        secondaryValue: `${t.receivedCount.toLocaleString('en-IN')} payment${t.receivedCount === 1 ? '' : 's'}`,
        accent: 'success',
        icon: 'ti-circle-check',
      },
      {
        id: 'awaiting',
        label: 'Awaiting Acknowledgement',
        primaryValue: `₹${formatSummaryAmount(t.awaiting)}`,
        secondaryValue: `${t.awaitingCount.toLocaleString('en-IN')} pending`,
        accent: 'warning',
        icon: 'ti-clock',
      },
      {
        id: 'total',
        label: 'Total Amount',
        primaryValue: `₹${formatSummaryAmount(t.total)}`,
        secondaryValue: `${t.totalCount.toLocaleString('en-IN')} entries`,
        accent: 'primary',
        icon: 'ti-sum',
      },
    ];
  }, [totals]);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const fromDateMax = toDate ? (toDate <= today ? toDate : today) : today;
  const toDateMin = fromDate || undefined;
  const toDateMax = today;

  const handleFromDateChange = (value: string) => {
    setFromDate(value);
    if (toDate && value && toDate < value) setToDate(value);
    setPage(1);
  };
  const handleToDateChange = (value: string) => {
    setToDate(value);
    if (fromDate && value && fromDate > value) setFromDate(value);
    setPage(1);
  };

  const handleAckClick = (entry: PaymentLedgerEntryResponse) => {
    if (entry.status === 'acknowledged') return;
    setAckEntryId(entry.id);
  };

  const handleAckConfirm = async () => {
    if (ackEntryId == null) return;
    setAckLoading(true);
    try {
      await acknowledgePaymentLedgerEntry(ackEntryId);
      setAckEntryId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to acknowledge');
    } finally {
      setAckLoading(false);
    }
  };

  const fromLabel = (entry: PaymentLedgerEntryResponse): string => paymentFromLabel(entry);
  const toLabel = (entry: PaymentLedgerEntryResponse): string => paymentToLabel(entry);

  const columns: Column<PaymentLedgerEntryResponse>[] = [
    {
      key: 'entity',
      label: 'From',
      minWidth: '130px',
      render: (entry) => fromLabel(entry),
    },
    {
      key: 'to',
      label: 'To',
      minWidth: '120px',
      render: (entry) => toLabel(entry),
    },
    {
      key: 'amount',
      label: 'Amount (INR)',
      align: 'right',
      minWidth: '160px',
      render: (entry) => (
        <span className="text-success">
          {Math.abs(Number(entry.amount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'paymentType',
      label: 'Type',
      minWidth: '100px',
      render: (entry) => (entry.paymentType || '').replace('_', ' '),
    },
    { key: 'ledgerDate', label: 'Date', minWidth: '110px', render: (entry) => formatDate(entry.ledgerDate) },
    {
      key: 'status',
      label: 'Status',
      minWidth: '120px',
      render: (entry) => (
        <span className={entry.status === 'acknowledged' ? 'badge bg-success' : 'badge bg-warning text-dark'}>
          {entry.status === 'acknowledged' ? 'Received' : 'Pending'}
        </span>
      ),
    },
    {
      key: 'transactionImageUrl',
      label: 'Image 1',
      minWidth: '100px',
      render: (entry) =>
        entry.transactionImageUrl ? (
          <a href={entry.transactionImageUrl} target="_blank" rel="noopener noreferrer" className="text-primary small">
            View
          </a>
        ) : (
          '—'
        ),
    },
    {
      key: 'transactionImageUrl2',
      label: 'Image 2',
      minWidth: '100px',
      render: (entry) =>
        entry.transactionImageUrl2 ? (
          <a href={entry.transactionImageUrl2} target="_blank" rel="noopener noreferrer" className="text-primary small">
            View
          </a>
        ) : (
          '—'
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      minWidth: '180px',
      render: (entry) => (
        <div className="d-flex gap-1 flex-wrap align-items-center">
          {showAddEdit && canUpdatePayment && (
            <Button
              type="button"
              variant="outline-secondary"
              size="small"
              onClick={() => setEditEntryId(entry.id)}
              title="Edit entry"
              aria-label="Edit entry"
            >
              <i className="ti ti-pencil" aria-hidden />
            </Button>
          )}
          {entry.status === 'acknowledged' ? (
            <span className="text-muted small align-self-center">Received</span>
          ) : canAcknowledge(entry) ? (
            isHqUser ? (
              <Button
                type="button"
                variant="outline-primary"
                size="small"
                onClick={() => handleAckClick(entry)}
                title="Acknowledge"
                aria-label="Acknowledge"
              >
                <i className="ti ti-circle-check" aria-hidden />
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline-primary"
                size="small"
                onClick={() => handleAckClick(entry)}
                title="Acknowledge"
                aria-label="Acknowledge"
              >
                <i className="ti ti-circle-check" aria-hidden />
              </Button>
            )
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="container px-2 px-md-3">
      <PageHeader
        className="mb-3"
        title={pageTitle}
        subtitle="Unified payment ledger filtered for this flow. Acknowledge when received."
        actions={
          showAddEdit ? (
            <Button variant="primary" size="small" onClick={() => setShowNewEntryModal(true)}>
              Add entry
            </Button>
          ) : undefined
        }
      />

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <CloseButton onClick={() => setError(null)} />
        </div>
      )}

      <ReportSummaryTotalsBar
        cards={totalCards}
        loading={totalsLoading}
        className="pl-publication-payments-totals mb-3"
      />

      <NewPaymentEntryModal
        isOpen={showNewEntryModal}
        onClose={() => setShowNewEntryModal(false)}
        onSuccess={load}
        category={category}
        toEntityLabel={toEntityLabel}
        defaultEntityType={category === 'publication_br_sc' ? 'branch' : 'subcentre'}
      />

      <div className="card mb-3">
        <div className="card-body">
          <div className="pl-filter-row row g-2 align-items-end mb-3">
            {canChangeFilter && (
              <>
                <div className="col-12 col-md-3">
                  <DirectoryEntityFilter
                    kind="branch"
                    label="Branch (from)"
                    allLabel="All branches"
                    value={branchId}
                    onChange={(v) => { setBranchId(v); setPage(1); }}
                    enabled={canChangeFilter}
                  />
                </div>
                <div className="col-12 col-md-3">
                  <DirectoryEntityFilter
                    kind="subcentre"
                    label={subcentreFilterLabel}
                    allLabel="All subcentres"
                    value={subcentreId}
                    onChange={(v) => { setSubcentreId(v); setPage(1); }}
                    enabled={canChangeFilter}
                  />
                </div>
              </>
            )}
            <div className="col-6 col-md-2">
              <label className="form-label small mb-0">From date</label>
              <FormControlInput
                type="date"
                value={fromDate}
                max={fromDateMax}
                onChange={(e) => handleFromDateChange(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small mb-0">To date</label>
              <FormControlInput
                type="date"
                value={toDate}
                min={toDateMin}
                max={toDateMax}
                onChange={(e) => handleToDateChange(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body px-2 py-3">
          <DataTable<PaymentLedgerEntryResponse>
            data={entries}
            columns={columns}
            isLoading={loading}
            emptyMessage="No entries. Use Add entry to create one."
            keyExtractor={(entry) => String(entry.id)}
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

      <Modal
        isOpen={ackEntryId != null}
        onClose={() => setAckEntryId(null)}
        title="Acknowledge payment"
        size="sm"
        footer={
          <ModalFooterButtons
            onCancel={() => setAckEntryId(null)}
            onConfirm={handleAckConfirm}
            confirmLabel="Acknowledge"
            isLoading={ackLoading}
          />
        }
      >
        <p className="mb-0">Mark this payment as received?</p>
      </Modal>

      <PaymentLedgerEditModal
        isOpen={editEntryId != null}
        entryId={editEntryId}
        onClose={() => setEditEntryId(null)}
        onSaved={load}
        showPublicationFields={true}
      />
    </div>
  );
};
