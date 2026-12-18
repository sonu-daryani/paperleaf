/**
 * Stock Return API
 * Branch/Subcentre create request with items; recipient (Subcentre/HQ) acknowledges.
 */
import { capPageSize } from '../constants/api';
import { requestHandler } from '../utils/requestHandler';

export interface StockReturnItemCreate {
  productId: number;
  quantity: number;
}

export interface StockReturnCreatePayload {
  toEntityType: 'subcentre' | 'hq';
  toSubcentreId?: number;
  remarks?: string;
  items: StockReturnItemCreate[];
}

export interface StockReturnItemResponse {
  id: number;
  stockReturnRequestId: number;
  productId: number;
  quantity: number;
  createdAt: string;
}

export const STOCK_RETURN_STATUS = {
  PENDING_ACK: 'pending_ack',
  ACKNOWLEDGED: 'acknowledged',
} as const;

export interface StockReturnResponse {
  id: number;
  reference?: string;
  invoiceNum?: string;
  fromEntityType: string;
  fromBranchId?: number;
  fromSubcentreId?: number;
  toEntityType: string;
  toSubcentreId?: number;
  status: string;
  amount?: number;
  createdByUserId?: number;
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedByUserId?: number;
  remarks?: string;
  items?: StockReturnItemResponse[];
  fromBranchCode?: string;
  fromBranchName?: string;
  fromSubcentreCode?: string;
  fromSubcentreName?: string;
  toSubcentreCode?: string;
  toSubcentreName?: string;
}

export interface PaginatedStockReturnResponse {
  items: StockReturnResponse[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
}

function normalizeItem(raw: Record<string, unknown>): StockReturnItemResponse {
  return {
    id: raw.id as number,
    stockReturnRequestId: (raw.stock_return_request_id ?? raw.stockReturnRequestId) as number,
    productId: (raw.product_id ?? raw.productId) as number,
    quantity: raw.quantity as number,
    createdAt: (raw.created_at ?? raw.createdAt) as string,
  };
}

function normalizeStockReturn(raw: Record<string, unknown>): StockReturnResponse {
  const items = raw.items as Record<string, unknown>[] | undefined;
  return {
    id: raw.id as number,
    reference: (raw.reference as string) ?? undefined,
    invoiceNum: (raw.invoice_num ?? raw.invoiceNum) as string | undefined,
    fromEntityType: (raw.from_entity_type ?? raw.fromEntityType) as string,
    fromBranchId: (raw.from_branch_id ?? raw.fromBranchId) as number | undefined,
    fromSubcentreId: (raw.from_subcentre_id ?? raw.fromSubcentreId) as number | undefined,
    toEntityType: (raw.to_entity_type ?? raw.toEntityType) as string,
    toSubcentreId: (raw.to_subcentre_id ?? raw.toSubcentreId) as number | undefined,
    status: raw.status as string,
    amount: (raw.amount as number) ?? undefined,
    createdByUserId: (raw.created_by_user_id ?? raw.createdByUserId) as number | undefined,
    createdAt: (raw.created_at ?? raw.createdAt) as string,
    acknowledgedAt: (raw.acknowledged_at ?? raw.acknowledgedAt) as string | undefined,
    acknowledgedByUserId: (raw.acknowledged_by_user_id ?? raw.acknowledgedByUserId) as number | undefined,
    remarks: raw.remarks as string | undefined,
    items: Array.isArray(items) ? items.map(normalizeItem) : undefined,
    fromBranchCode: (raw.from_branch_code ?? raw.fromBranchCode) as string | undefined,
    fromBranchName: (raw.from_branch_name ?? raw.fromBranchName) as string | undefined,
    fromSubcentreCode: (raw.from_subcentre_code ?? raw.fromSubcentreCode) as string | undefined,
    fromSubcentreName: (raw.from_subcentre_name ?? raw.fromSubcentreName) as string | undefined,
    toSubcentreCode: (raw.to_subcentre_code ?? raw.toSubcentreCode) as string | undefined,
    toSubcentreName: (raw.to_subcentre_name ?? raw.toSubcentreName) as string | undefined,
  };
}

const DEFAULT_PAGE_SIZE = 20;

export interface StockSummaryItemResponse {
  productId: number;
  productCode: string;
  productName: string;
  stockInQty: number;
  stockInAmount: number;
  saleQty: number;
  saleAmount: number;
  stockReturnQty: number;
  stockReturnAmount: number;
  availableQty: number;
  availableAmount: number;
}

/** Stock summary by product for the given entity (branch / subcentre / hq). Filter by branch_id or subcentre_id for HQ. */
export const getStockSummary = async (params: {
  entity_type: 'branch' | 'subcentre' | 'hq';
  branch_id?: number | string;
  subcentre_id?: number | string;
  product_id?: number | string;
}): Promise<StockSummaryItemResponse[]> => {
  const searchParams = new URLSearchParams();
  searchParams.set('entity_type', params.entity_type);
  if (params.branch_id != null) searchParams.set('branch_id', String(params.branch_id));
  if (params.subcentre_id != null) searchParams.set('subcentre_id', String(params.subcentre_id));
  if (params.product_id != null && params.product_id !== '') searchParams.set('product_id', String(params.product_id));
  const q = searchParams.toString();
  const raw = await requestHandler.get<unknown[]>(`/api/v1/stock-returns/stock-summary?${q}`);
  if (!Array.isArray(raw)) return [];
  return raw.map((row: unknown) => {
    const r = row as Record<string, unknown>;
    return {
      productId: (r.product_id ?? r.productId) as number,
      productCode: String(r.product_code ?? r.productCode ?? ''),
      productName: String(r.product_name ?? r.productName ?? ''),
      stockInQty: Number(r.stock_in_qty ?? r.stockInQty ?? 0),
      stockInAmount: Number(r.stock_in_amount ?? r.stockInAmount ?? 0),
      saleQty: Number(r.sale_qty ?? r.saleQty ?? 0),
      saleAmount: Number(r.sale_amount ?? r.saleAmount ?? 0),
      stockReturnQty: Number(r.stock_return_qty ?? r.stockReturnQty ?? 0),
      stockReturnAmount: Number(r.stock_return_amount ?? r.stockReturnAmount ?? 0),
      availableQty: Number(r.available_qty ?? r.availableQty ?? 0),
      availableAmount: Number(r.available_amount ?? r.availableAmount ?? 0),
    };
  });
};

/** Available stock-in (quantity) per product for current user's entity. Keys are product IDs (number). */
export const getStockInByProduct = async (): Promise<Record<number, number>> => {
  const raw = await requestHandler.get<Record<string, number>>('/api/v1/stock-returns/stock-in-by-product');
  const out: Record<number, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) {
      const id = Number(k);
      if (!Number.isNaN(id) && typeof v === 'number') out[id] = v;
    }
  }
  return out;
};

export const getStockReturns = async (params?: {
  from_branch_id?: number | string;
  from_subcentre_id?: number | string;
  from_entity_type?: string;
  to_subcentre_id?: number | string;
  to_entity_type?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedStockReturnResponse> => {
  const searchParams = new URLSearchParams();
  if (params?.from_branch_id != null) searchParams.set('from_branch_id', String(params.from_branch_id));
  if (params?.from_subcentre_id != null) searchParams.set('from_subcentre_id', String(params.from_subcentre_id));
  if (params?.from_entity_type) searchParams.set('from_entity_type', params.from_entity_type);
  if (params?.to_subcentre_id != null) searchParams.set('to_subcentre_id', String(params.to_subcentre_id));
  if (params?.to_entity_type) searchParams.set('to_entity_type', params.to_entity_type);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.search?.trim()) searchParams.set('search', params.search.trim());
  searchParams.set('page', String(params?.page ?? 1));
  searchParams.set('limit', String(capPageSize(params?.limit ?? DEFAULT_PAGE_SIZE)));
  const q = searchParams.toString();
  const res = await requestHandler.get<PaginatedStockReturnResponse>(`/api/v1/stock-returns?${q}`);
  const items = Array.isArray(res.items)
    ? (res.items as unknown as Record<string, unknown>[]).map(normalizeStockReturn)
    : [];
  return { ...res, items };
};

export const getStockReturnById = async (id: number): Promise<StockReturnResponse> => {
  const raw = await requestHandler.get<StockReturnResponse | Record<string, unknown>>(`/api/v1/stock-returns/${id}`);
  if (raw && typeof (raw as Record<string, unknown>).from_entity_type !== 'undefined') {
    return normalizeStockReturn(raw as Record<string, unknown>);
  }
  return raw as StockReturnResponse;
};

export const createStockReturn = async (data: StockReturnCreatePayload): Promise<StockReturnResponse> => {
  const raw = await requestHandler.post<Record<string, unknown>>('/api/v1/stock-returns', data);
  return normalizeStockReturn(raw);
};

export const acknowledgeStockReturn = async (id: number): Promise<StockReturnResponse> => {
  const raw = await requestHandler.post<Record<string, unknown>>(`/api/v1/stock-returns/${id}/acknowledge`);
  return normalizeStockReturn(raw);
};
