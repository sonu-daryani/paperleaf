/**
 * Payment Summary – completed sales, acknowledged payouts & stock returns, pending balance.
 * Pending = sales − received − stock return (confirmed/acknowledged only).
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePatchSearchParams, useUrlQueryState } from '../hooks/useUrlQueryState';
import {
  getPaymentLedgerEntries,
  getPaymentLedgerSummaryTotals,
  type PaymentLedgerEntryResponse,
  type PaymentLedgerSummaryTotalsResponse,
} from '../services/paymentLedgerApi';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { FormControlInput } from '../components/atoms/FormControlInput';
import { DirectoryEntityFilter } from '../components/molecules/DirectoryEntityFilter';
import { authApi } from '../services/authApi';
import type { UserResponse } from '../services/authApi';
import { getUserBranchIds, getUserSubcentreIds } from '../utils/userEntity';
import { paymentFromLabel, paymentToLabel } from '../utils/entityLabel';
import { ReportSummaryTotalsBar, type ReportSummaryTotalCard } from '../components/molecules/ReportSummaryTotalsBar';
import { formatSummaryAmount } from '../utils/reportSummaryTotals';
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

type SummaryEntityType = 'branch' | 'subcentre' | 'hq';

function categoryOptionsForEntity(et: SummaryEntityType): { value: '' | string; label: string }[] {
  if (et === 'hq') {
    return [
      { value: '', label: 'SC → HQ (all)' },
      { value: 'publication_sc_hq', label: 'Publication (SC - HQ)' },
    ];
  }
  if (et === 'subcentre') {
    return [
      { value: '', label: 'BR → SC (all)' },
      { value: 'publication_br_sc', label: 'Publication (BR - SC)' },
    ];
  }
  return [{ value: '', label: 'All categories' }];
}

export const PaymentSummaryPage = () => {
  const [entries, setEntries] = useState<PaymentLedgerEntryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [summaryTotals, setSummaryTotals] = useState<PaymentLedgerSummaryTotalsResponse | null>(null);
  const [totalsLoading, setTotalsLoading] = useState(true);
  const [userEntity, setUserEntity] = useState<{
    entityType: SummaryEntityType | 'multi';
    branchId?: number | string;
    subcentreId?: number | string;
  } | null>(null);
  const patchSearchParams = usePatchSearchParams();
  const [searchParams] = useSearchParams();
  const [entityTypeRaw, setEntityTypeRaw] = useUrlQueryState('entity_type', 'hq');
  const [branchId, setBranchId] = useUrlQueryState('branch_id');
  const [subcentreId, setSubcentreId] = useUrlQueryState('subcentre_id');
  const entityType: SummaryEntityType =
    entityTypeRaw === 'branch' || entityTypeRaw === 'subcentre' || entityTypeRaw === 'hq'
      ? entityTypeRaw
      : 'hq';
  const setEntityType = useCallback(
    (et: SummaryEntityType) => {
      patchSearchParams({ entity_type: et, branch_id: null, subcentre_id: null });
      setEntityTypeRaw(et);
      setBranchId('');
      setSubcentreId('');
    },
    [patchSearchParams, setEntityTypeRaw, setBranchId, setSubcentreId]
  );

  useEffect(() => {
    authApi.getCurrentUser().then((u: UserResponse) => {
      const et = (u.entityType ?? (u as { entity_type?: string })?.entity_type ?? '').toString().toLowerCase();
      let entityType: SummaryEntityType | 'multi' =
        et === 'branch' || et === 'subcentre' || et === 'hq' || et === 'multi' ? (et as SummaryEntityType | 'multi') : 'hq';
      const branchId = u.branchId ?? u.locationContext?.branchId ?? undefined;
      const subcentreId = u.subcentreId ?? u.locationContext?.subcentreId ?? undefined;
      const hasB = getUserBranchIds(u).length > 0;
      const hasS = getUserSubcentreIds(u).length > 0;
      if (entityType === 'multi' || (hasB && hasS)) {
        entityType = 'multi';
      } else if (hasB && entityType !== 'hq') {
        entityType = 'branch';
      } else if (hasS && entityType !== 'hq') {
        entityType = 'subcentre';
      }
      setUserEntity({ entityType, branchId, subcentreId });
      if (!searchParams.has('entity_type')) {
        if (entityType === 'branch' || entityType === 'multi') setEntityType('branch');
        else if (entityType === 'subcentre') setEntityType('subcentre');
        else if (entityType === 'hq') setEntityType('hq');
      }
      if ((entityType === 'branch' || entityType === 'multi') && branchId != null && !searchParams.has('branch_id')) {
        setBranchId(String(branchId));
      }
      if (entityType === 'subcentre' && subcentreId != null && !searchParams.has('subcentre_id')) {
        setSubcentreId(String(subcentreId));
      }
    }).catch(() => setUserEntity(null));
  }, [searchParams, setEntityType, setBranchId, setSubcentreId]);

  const canChangeFilter = userEntity?.entityType === 'hq';
  const categoryOptions = useMemo(() => categoryOptionsForEntity(entityType), [entityType]);

  useEffect(() => {
    if (entityType === 'hq' && category === 'publication_br_sc') setCategory('');
    if (entityType === 'subcentre' && category === 'publication_sc_hq') setCategory('');
  }, [entityType, category]);

  const summaryParams = useMemo(() => {
    const params: Parameters<typeof getPaymentLedgerSummaryTotals>[0] = {
      summary_entity_type: entityType,
    };
    if (category) params.category = category;
    if (fromDate) params.from_date = fromDate;
    if (toDate) params.to_date = toDate;
    if (entityType === 'branch' && branchId !== '') params.summary_branch_id = branchId;
    if (entityType === 'subcentre' && subcentreId !== '') params.summary_subcentre_id = subcentreId;
    if (entityType === 'hq') {
      if (branchId !== '') params.summary_branch_id = branchId;
      if (subcentreId !== '') params.summary_subcentre_id = subcentreId;
    }
    return params;
  }, [entityType, branchId, subcentreId, category, fromDate, toDate]);

  const listParams = useMemo(
    () => ({
      ...summaryParams,
      status: 'acknowledged' as const,
      page,
      limit: pageSize,
    }),
    [summaryParams, page, pageSize]
  );

  const loadTotals = useCallback(async () => {
    if (!userEntity) return;
    setTotalsLoading(true);
    try {
      const totals = await getPaymentLedgerSummaryTotals(summaryParams);
      setSummaryTotals(totals);
    } catch (e) {
      setSummaryTotals(null);
      setError((prev) => prev ?? (e instanceof Error ? e.message : 'Failed to load payment totals'));
    } finally {
      setTotalsLoading(false);
    }
  }, [summaryParams, userEntity]);

  const loadEntries = useCallback(async () => {
    if (!userEntity) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getPaymentLedgerEntries(listParams);
      setEntries(res.items ?? []);
      setTotal(res.total ?? 0);
      setTotalPages(res.total_pages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load payment summary');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [listParams, userEntity]);

  useEffect(() => {
    if (userEntity) loadTotals();
  }, [loadTotals, userEntity]);

  useEffect(() => {
    if (userEntity) loadEntries();
  }, [loadEntries, userEntity]);

  const handlePageChange = useCallback((p: number) => setPage(p), []);
  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const fromLabel = (entry: PaymentLedgerEntryResponse): string => paymentFromLabel(entry);
  const toLabel = (entry: PaymentLedgerEntryResponse): string => paymentToLabel(entry);
  const categoryLabel = (entry: PaymentLedgerEntryResponse): string => {
    const c = (entry.category ?? '').toLowerCase();
    if (c === 'publication_sc_hq') return 'SC - HQ';
    if (c === 'publication_br_sc') return 'BR - SC';
    return '—';
  };

  const paymentTotalCards: ReportSummaryTotalCard[] = useMemo(() => {
    const t = summaryTotals ?? {
      paymentInitiated: 0,
      paymentReceived: 0,
      stockReturnAmount: 0,
      pendingPayment: 0,
    };
    return [
      {
        id: 'payment-initiated',
        label: 'Payment Initiated',
        primaryValue: `₹${formatSummaryAmount(t.paymentInitiated)}`,
        secondaryValue: 'Completed sales (stock out value)',
        accent: 'primary',
        icon: 'ti-receipt',
      },
      {
        id: 'payment-received',
        label: 'Payment Received',
        primaryValue: `₹${formatSummaryAmount(t.paymentReceived)}`,
        secondaryValue:
          entityType === 'hq'
            ? 'Acknowledged payouts (SC→HQ)'
            : entityType === 'subcentre'
              ? 'Acknowledged payouts (BR→SC)'
              : '—',
        accent: 'success',
        icon: 'ti-cash',
      },
      {
        id: 'stock-return',
        label: 'Stock Return',
        primaryValue: `₹${formatSummaryAmount(t.stockReturnAmount)}`,
        secondaryValue:
          entityType === 'hq'
            ? 'Acknowledged returns to HQ'
            : entityType === 'subcentre'
              ? 'Acknowledged returns to subcentre'
              : '—',
        accent: 'warning',
        icon: 'ti-arrow-back-up',
      },
      {
        id: 'pending-payment',
        label: 'Pending Payment',
        primaryValue: `₹${formatSummaryAmount(t.pendingPayment)}`,
        secondaryValue: 'Sales − Received − Stock return',
        accent: t.pendingPayment > 0 ? 'warning' : 'info',
        icon: 'ti-clock',
      },
    ];
  }, [summaryTotals, entityType]);

  const columns: Column<PaymentLedgerEntryResponse>[] = [
    { key: 'from', label: 'From', minWidth: '130px', render: (entry) => fromLabel(entry) },
    { key: 'to', label: 'To', minWidth: '120px', render: (entry) => toLabel(entry) },
    { key: 'category', label: 'Category', minWidth: '100px', render: (entry) => categoryLabel(entry) },
    {
      key: 'amount',
      label: 'Amount (INR)',
      align: 'right',
      minWidth: '120px',
      render: (entry) => (
        <span className="text-success">
          {Math.abs(Number(entry.amount)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    { key: 'ledgerDate', label: 'Date', minWidth: '110px', render: (entry) => formatDate(entry.ledgerDate) },
    {
      key: 'acknowledgedAt',
      label: 'Acknowledged',
      minWidth: '110px',
      render: (entry) => formatDate(entry.acknowledgedAt),
    },
  ];

  const filterToolbar = (showEntityFilters: boolean) => (
    <div className="pl-report-summary-page__toolbar" role="search">
      <div className="pl-report-summary-page__toolbar-group pl-report-summary-page__toolbar-group--primary">
        {showEntityFilters && (
          <div className="pl-report-summary-page__toolbar-field pl-report-summary-page__toolbar-field--entity">
            <label className="form-label small mb-0" htmlFor="payment-summary-entity">
              Entity
            </label>
            <select
              id="payment-summary-entity"
              className="form-select pl-input pl-select"
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value as SummaryEntityType);
                setBranchId('');
                setSubcentreId('');
                setPage(1);
              }}
            >
              <option value="hq">HQ</option>
              <option value="subcentre">Subcentre</option>
              <option value="branch">Branch</option>
            </select>
          </div>
        )}
        {showEntityFilters && entityType === 'branch' && (
          <DirectoryEntityFilter
            kind="branch"
            label="Branch"
            allLabel="All branches"
            value={branchId}
            onChange={(v) => { setBranchId(v); setPage(1); }}
            enabled={canChangeFilter}
            className="pl-report-summary-page__toolbar-field--directory"
          />
        )}
        {showEntityFilters && entityType === 'subcentre' && (
          <DirectoryEntityFilter
            kind="subcentre"
            label="Subcentre"
            allLabel="All subcentres"
            value={subcentreId}
            onChange={(v) => { setSubcentreId(v); setPage(1); }}
            enabled={canChangeFilter}
            className="pl-report-summary-page__toolbar-field--directory"
          />
        )}
        {showEntityFilters && entityType === 'hq' && (
          <>
            <DirectoryEntityFilter
              kind="subcentre"
              label="Subcentre"
              allLabel="All subcentres"
              value={subcentreId}
              onChange={(v) => { setSubcentreId(v); setPage(1); }}
              enabled={canChangeFilter}
              className="pl-report-summary-page__toolbar-field--directory"
            />
            <DirectoryEntityFilter
              kind="branch"
              label="Branch"
              allLabel="All branches"
              value={branchId}
              onChange={(v) => { setBranchId(v); setPage(1); }}
              enabled={canChangeFilter}
              className="pl-report-summary-page__toolbar-field--directory"
            />
          </>
        )}
      </div>
      <div className="pl-report-summary-page__toolbar-group pl-report-summary-page__toolbar-group--secondary">
        <div className="pl-report-summary-page__toolbar-field">
          <label className="form-label small mb-0">Category</label>
          <select
            className="form-select pl-input pl-select"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          >
            {categoryOptions.map((o) => (
              <option key={o.value || 'all'} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="pl-report-summary-page__toolbar-field">
          <label className="form-label small mb-0">From date</label>
          <FormControlInput
            type="date"
            value={fromDate}
            max={toDate || today}
            onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
          />
        </div>
        <div className="pl-report-summary-page__toolbar-field">
          <label className="form-label small mb-0">To date</label>
          <FormControlInput
            type="date"
            value={toDate}
            min={fromDate}
            max={today}
            onChange={(e) => { setToDate(e.target.value); setPage(1); }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="container-fluid pt-3 pl-report-summary-page pl-report-summary-page--payment">
      <PageHeader
        className="mb-3"
        title="Payment Summary"
        subtitle="Based on completed requisitions and acknowledged payouts and stock returns only (no pending items). Pending = sales − received − stock return."
      />

      {userEntity && filterToolbar(canChangeFilter)}
      {userEntity && !canChangeFilter && filterToolbar(false)}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <ReportSummaryTotalsBar cards={paymentTotalCards} loading={totalsLoading} />

      <section className="pl-report-summary-page__table" aria-label="Payment summary table">
        <DataTable
          columns={columns}
          data={entries}
          keyExtractor={(entry) => String(entry.id)}
          isLoading={loading}
          viewportScroll={false}
          emptyMessage={entries.length === 0 && !loading ? 'No payments for the selected filters.' : undefined}
          pagination={
            totalPages > 1 || total > pageSize
              ? {
                  currentPage: page,
                  totalPages,
                  totalItems: total,
                  pageSize,
                  pageSizeOptions: PAGE_SIZE_OPTIONS,
                  onPageChange: handlePageChange,
                  onPageSizeChange: handlePageSizeChange,
                }
              : undefined
          }
        />
      </section>
    </div>
  );
};
