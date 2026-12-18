/**
 * Payment Ledger API – unified ledger; filter by category for publication payments (SC-HQ, BR-SC)
 */
import { capPageSize } from '../constants/api';
import { requestHandler } from '../utils/requestHandler';

export interface PaymentLedgerEntryResponse {
  id: number;
  entityType: string;
  entityBranchId?: number;
  entitySubcentreId?: number;
  amount: number;
  paymentType: string;
  referenceType?: string;
  referenceId?: number;
  ledgerDate: string;
  description?: string;
  createdAt: string;
  createdByUserId?: number;
  category?: string;
  toEntityType?: string;
  toSubcentreId?: number;
  status?: string;
  acknowledgedAt?: string;
  acknowledgedByUserId?: number;
  transactionImageUrl?: string;
  transactionImageUrl2?: string;
  /** Display names from API for From/To (e.g. "Orai", "Agra") */
  entityBranchName?: string;
  entitySubcentreName?: string;
  toSubcentreName?: string;
}

export interface PaymentLedgerEntryCreate {
  entityType: string;
  entityBranchId?: number | string;
  entitySubcentreId?: number | string;
  amount: number;
  paymentType: string;
  referenceType?: string;
  referenceId?: number;
  ledgerDate: string;
  description?: string;
  category?: string;
  toEntityType?: string;
  toSubcentreId?: number | string;
  transactionImageUrl?: string;
  transactionImageUrl2?: string;
}

export interface PaginatedPaymentLedgerResponse {
  items: PaymentLedgerEntryResponse[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
}

export interface PaymentLedgerSummaryTotalsResponse {
  paymentInitiated: number;
  paymentReceived: number;
  stockReturnAmount: number;
  pendingPayment: number;
}

export interface PublicationPaymentTotalsResponse {
  received: number;
  awaiting: number;
  total: number;
  receivedCount: number;
  awaitingCount: number;
  totalCount: number;
}

const DEFAULT_PAGE_SIZE = 20;

function optNum(v: unknown): number | undefined {
  return typeof v === 'number' && !Number.isNaN(v) ? v : undefined;
}
function optStr(v: unknown): string | undefined {
  return v == null ? undefined : String(v);
}

/** Normalize a raw API item (snake_case or camelCase) to PaymentLedgerEntryResponse so the UI always has camelCase. */
function normalizeEntry(raw: Record<string, unknown>): PaymentLedgerEntryResponse {
  return {
    id: Number(raw.id ?? 0),
    entityType: String(raw.entityType ?? raw.entity_type ?? ''),
    entityBranchId: optNum(raw.entityBranchId ?? raw.entity_branch_id),
    entitySubcentreId: optNum(raw.entitySubcentreId ?? raw.entity_subcentre_id),
    amount: Number(raw.amount ?? 0),
    paymentType: String(raw.paymentType ?? raw.payment_type ?? ''),
    referenceType: optStr(raw.referenceType ?? raw.reference_type),
    referenceId: optNum(raw.referenceId ?? raw.reference_id),
    ledgerDate: String(raw.ledgerDate ?? raw.ledger_date ?? ''),
    description: optStr(raw.description),
    createdAt: String(raw.createdAt ?? raw.created_at ?? ''),
    createdByUserId: optNum(raw.createdByUserId ?? raw.created_by_user_id),
    category: optStr(raw.category),
    toEntityType: optStr(raw.toEntityType ?? raw.to_entity_type),
    toSubcentreId: optNum(raw.toSubcentreId ?? raw.to_subcentre_id),
    status: optStr(raw.status),
    acknowledgedAt: optStr(raw.acknowledgedAt ?? raw.acknowledged_at),
    acknowledgedByUserId: optNum(raw.acknowledgedByUserId ?? raw.acknowledged_by_user_id),
    transactionImageUrl: optStr(raw.transactionImageUrl ?? raw.transaction_image_url),
    transactionImageUrl2: optStr(raw.transactionImageUrl2 ?? raw.transaction_image_url_2),
    entityBranchName: optStr(raw.entityBranchName ?? raw.entity_branch_name),
    entitySubcentreName: optStr(raw.entitySubcentreName ?? raw.entity_subcentre_name),
    toSubcentreName: optStr(raw.toSubcentreName ?? raw.to_subcentre_name),
  };
}

export const getPublicationPaymentTotals = async (params: {
  category: 'publication_sc_hq' | 'publication_br_sc';
  entity_type?: string;
  entity_branch_id?: number | string;
  entity_subcentre_id?: number | string;
  to_subcentre_id?: number | string;
  from_date?: string;
  to_date?: string;
}): Promise<PublicationPaymentTotalsResponse> => {
  const search = new URLSearchParams();
  search.set('category', params.category);
  if (params.entity_type) search.set('entity_type', params.entity_type);
  if (params.entity_branch_id != null) search.set('entity_branch_id', String(params.entity_branch_id));
  if (params.entity_subcentre_id != null) search.set('entity_subcentre_id', String(params.entity_subcentre_id));
  if (params.to_subcentre_id != null) search.set('to_subcentre_id', String(params.to_subcentre_id));
  if (params.from_date) search.set('from_date', params.from_date);
  if (params.to_date) search.set('to_date', params.to_date);
  const raw = await requestHandler.get<Record<string, unknown>>(
    `/api/v1/payment-ledger/publication-totals?${search.toString()}`
  );
  return {
    received: Number(raw.received ?? 0),
    awaiting: Number(raw.awaiting ?? 0),
    total: Number(raw.total ?? 0),
    receivedCount: Number(raw.received_count ?? raw.receivedCount ?? 0),
    awaitingCount: Number(raw.awaiting_count ?? raw.awaitingCount ?? 0),
    totalCount: Number(raw.total_count ?? raw.totalCount ?? 0),
  };
};

export const getPaymentLedgerSummaryTotals = async (params: {
  summary_entity_type: 'hq' | 'branch' | 'subcentre';
  summary_branch_id?: number | string;
  summary_subcentre_id?: number | string;
  category?: string;
  from_date?: string;
  to_date?: string;
}): Promise<PaymentLedgerSummaryTotalsResponse> => {
  const search = new URLSearchParams();
  search.set('summary_entity_type', params.summary_entity_type);
  if (params.summary_branch_id != null && params.summary_branch_id !== '') {
    search.set('summary_branch_id', String(params.summary_branch_id));
  }
  if (params.summary_subcentre_id != null && params.summary_subcentre_id !== '') {
    search.set('summary_subcentre_id', String(params.summary_subcentre_id));
  }
  if (params.category) search.set('category', params.category);
  if (params.from_date) search.set('from_date', params.from_date);
  if (params.to_date) search.set('to_date', params.to_date);
  const q = search.toString();
  const raw = await requestHandler.get<Record<string, unknown>>(
    `/api/v1/payment-ledger/summary-totals?${q}`
  );
  return {
    paymentInitiated: Number(raw.payment_initiated ?? raw.paymentInitiated ?? 0),
    paymentReceived: Number(raw.payment_received ?? raw.paymentReceived ?? 0),
    stockReturnAmount: Number(raw.stock_return_amount ?? raw.stockReturnAmount ?? 0),
    pendingPayment: Number(raw.pendingPayment ?? raw.pending_payment ?? 0),
  };
};

export const getPaymentLedgerEntries = async (params?: {
  summary_entity_type?: 'hq' | 'branch' | 'subcentre';
  summary_branch_id?: number | string;
  summary_subcentre_id?: number | string;
  entity_type?: string;
  entity_branch_id?: number | string;
  entity_subcentre_id?: number | string;
  to_subcentre_id?: number | string;
  payment_type?: string;
  category?: string;
  status?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedPaymentLedgerResponse> => {
  const search = new URLSearchParams();
  if (params?.summary_entity_type) search.set('summary_entity_type', params.summary_entity_type);
  if (params?.summary_branch_id != null && params.summary_branch_id !== '') {
    search.set('summary_branch_id', String(params.summary_branch_id));
  }
  if (params?.summary_subcentre_id != null && params.summary_subcentre_id !== '') {
    search.set('summary_subcentre_id', String(params.summary_subcentre_id));
  }
  if (params?.entity_type) search.set('entity_type', params.entity_type);
  if (params?.entity_branch_id != null) search.set('entity_branch_id', String(params.entity_branch_id));
  if (params?.entity_subcentre_id != null) search.set('entity_subcentre_id', String(params.entity_subcentre_id));
  if (params?.to_subcentre_id != null) search.set('to_subcentre_id', String(params.to_subcentre_id));
  if (params?.payment_type) search.set('payment_type', params.payment_type);
  if (params?.category) search.set('category', params.category);
  if (params?.status) search.set('status', params.status);
  if (params?.from_date) search.set('from_date', params.from_date);
  if (params?.to_date) search.set('to_date', params.to_date);
  search.set('page', String(params?.page ?? 1));
  search.set('limit', String(capPageSize(params?.limit ?? DEFAULT_PAGE_SIZE)));
  const q = search.toString();
  const res = await requestHandler.get<{
    items?: unknown[];
    total?: number;
    page?: number;
    total_pages?: number;
    page_size?: number;
  }>(`/api/v1/payment-ledger?${q}`);
  const items = Array.isArray(res.items) ? res.items : [];
  return {
    items: items.map((item) => normalizeEntry(typeof item === 'object' && item != null ? (item as Record<string, unknown>) : {})),
    total: res.total ?? 0,
    page: res.page ?? 1,
    total_pages: res.total_pages ?? 1,
    page_size: res.page_size ?? DEFAULT_PAGE_SIZE,
  };
};

export const createPaymentLedgerEntry = async (
  data: PaymentLedgerEntryCreate
): Promise<PaymentLedgerEntryResponse> => {
  return requestHandler.post<PaymentLedgerEntryResponse>('/api/v1/payment-ledger', data);
};

export const getPaymentLedgerEntry = async (entryId: number): Promise<PaymentLedgerEntryResponse> => {
  return requestHandler.get<PaymentLedgerEntryResponse>(`/api/v1/payment-ledger/${entryId}`);
};

export interface PaymentLedgerEntryUpdate {
  entityType?: string;
  entityBranchId?: number;
  entitySubcentreId?: number;
  amount?: number;
  paymentType?: string;
  referenceType?: string;
  referenceId?: number;
  ledgerDate?: string;
  description?: string;
  category?: string;
  toEntityType?: string;
  toSubcentreId?: number;
  transactionImageUrl?: string;
  transactionImageUrl2?: string;
}

export const updatePaymentLedgerEntry = async (
  entryId: number,
  data: PaymentLedgerEntryUpdate
): Promise<PaymentLedgerEntryResponse> => {
  return requestHandler.patch<PaymentLedgerEntryResponse>(`/api/v1/payment-ledger/${entryId}`, data);
};

export const acknowledgePaymentLedgerEntry = async (entryId: number): Promise<PaymentLedgerEntryResponse> => {
  return requestHandler.post<PaymentLedgerEntryResponse>(`/api/v1/payment-ledger/${entryId}/acknowledge`, {});
};
