import { useState, useEffect, useCallback } from 'react';
import {
  getPaymentLedgerEntries,
  type PaymentLedgerEntryResponse,
} from '../services/paymentLedgerApi';
import { Button } from '../components/atoms/Button';
import { CloseButton } from '../components/atoms/CloseButton';
import { FormControlInput } from '../components/atoms/FormControlInput';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { PaymentLedgerEditModal } from '../components/PaymentLedgerEditModal';
import { NewPaymentEntryModal } from '../components/NewPaymentEntryModal';
import { usePermission } from '../hooks/usePermissions';
import { PAYMENT_LEDGER_PERMISSIONS } from '../utils/permissions';
import { paymentFromLabel } from '../utils/entityLabel';
import { HqOnlyGuard } from '../components/HqOnlyGuard';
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

export const PaymentLedgerPage = () => {
  const [entries, setEntries] = useState<PaymentLedgerEntryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [entityType, setEntityType] = useState<string>('');
  const [paymentType, setPaymentType] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showNewEntryModal, setShowNewEntryModal] = useState(false);
  const [editEntryId, setEditEntryId] = useState<number | null>(null);
  const canUpdatePayment = usePermission(PAYMENT_LEDGER_PERMISSIONS.UPDATE);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof getPaymentLedgerEntries>[0] = { page, limit: pageSize };
      if (entityType) params.entity_type = entityType;
      if (paymentType) params.payment_type = paymentType;
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;
      const res = await getPaymentLedgerEntries(params);
      setEntries(res.items ?? []);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load payment ledger');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [entityType, paymentType, fromDate, toDate, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const fromDateMax = toDate ? (toDate <= today ? toDate : today) : today;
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

  const entityLabel = (entry: PaymentLedgerEntryResponse): string => paymentFromLabel(entry);

  const columns: Column<PaymentLedgerEntryResponse>[] = [
    {
      key: 'entity',
      label: 'Entity',
      minWidth: '160px',
      render: (entry) => entityLabel(entry),
    },
    {
      key: 'amount',
      label: 'Amount (INR)',
      align: 'right',
      minWidth: '120px',
      render: (entry) => (
        <span className={entry.amount < 0 ? 'text-red-600' : 'text-green-700'}>
          {Number(entry.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'paymentType',
      label: 'Type',
      minWidth: '110px',
      render: (entry) => entry.paymentType.replace('_', ' '),
    },
    { key: 'ledgerDate', label: 'Date', minWidth: '110px', render: (entry) => formatDate(entry.ledgerDate) },
    {
      key: 'reference',
      label: 'Reference',
      minWidth: '120px',
      render: (entry) =>
        entry.referenceType && entry.referenceId ? `${entry.referenceType} #${entry.referenceId}` : '—',
    },
    { key: 'description', label: 'Description', minWidth: '140px', render: (entry) => entry.description || '—' },
    {
      key: 'image1',
      label: 'Image 1',
      minWidth: '90px',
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
      key: 'image2',
      label: 'Image 2',
      minWidth: '90px',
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
      minWidth: '80px',
      render: (entry) =>
        canUpdatePayment ? (
          <Button
            type="button"
            variant="outline-secondary"
            size="small"
            onClick={() => setEditEntryId(entry.id)}
            title="Edit entry"
            aria-label="Edit entry"
            spinnerOnly
          >
            <i className="ti ti-pencil" aria-hidden />
          </Button>
        ) : null,
    },
  ];

  return (
    <HqOnlyGuard>
    <div className="container px-2 px-md-3">
      <PageHeader
        className="mb-3"
        title="Payment Ledger"
        subtitle="Payments in/out by Branch, Subcentre, and HQ."
        actions={
          <Button variant="primary" size="small" onClick={() => setShowNewEntryModal(true)}>
            Add entry
          </Button>
        }
      />

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <CloseButton onClick={() => setError(null)} />
        </div>
      )}

      <NewPaymentEntryModal
        isOpen={showNewEntryModal}
        onClose={() => setShowNewEntryModal(false)}
        onSuccess={load}
        defaultEntityType="branch"
      />

      <div className="card mb-3">
        <div className="card-body">
          <div className="pl-filter-row row g-2 align-items-end mb-3">
            <div className="col-6 col-md-2">
              <label className="form-label small mb-0">Entity</label>
              <select
                className="form-select pl-input pl-select"
                value={entityType}
                onChange={(e) => {
                  setEntityType(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All</option>
                <option value="branch">Branch</option>
                <option value="subcentre">Subcentre</option>
                <option value="hq">HQ</option>
              </select>
            </div>
            <div className="col-6 col-md-2">
              <label className="form-label small mb-0">Payment type</label>
              <select
                className="form-select pl-input pl-select"
                value={paymentType}
                onChange={(e) => {
                  setPaymentType(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All</option>
                <option value="payment_in">Payment in</option>
                <option value="payment_out">Payment out</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </div>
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
                min={fromDate || undefined}
                max={today}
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
            emptyMessage='No payment ledger entries. Use "Add entry" to create one.'
            keyExtractor={(entry) => entry.id}
                        minTableWidth={700}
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

      <PaymentLedgerEditModal
        isOpen={editEntryId != null}
        entryId={editEntryId}
        onClose={() => setEditEntryId(null)}
        onSaved={load}
        showPublicationFields={false}
      />
    </div>
    </HqOnlyGuard>
  );
};
