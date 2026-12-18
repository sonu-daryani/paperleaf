/**
 * Requisitions API
 * Branch → Subcentre only; Subcentre → HQ only; HQ can create on behalf of Branch or Subcentre
 */
import { capPageSize } from '../constants/api';
import { requestHandler } from '../utils/requestHandler';

type RequisitionIdentifier = string | number;

export interface RequisitionItemCreate {
  productId: number;
  quantity: number;
  unitPrice?: number;
}

export interface RequisitionCreatePayload {
  invoiceNum?: string;
  invoiceDate?: string;
  remarks?: string;
  adjustment?: number;
  items: RequisitionItemCreate[];
  /** HQ only: 'branch' | 'subcentre' | 'vendor' */
  onBehalfOf?: string;
  /** HQ only: when onBehalfOf === 'branch' */
  branchId?: number;
  /** HQ only: when onBehalfOf === 'subcentre' */
  subcentreId?: number;
  /** HQ only: when onBehalfOf === 'vendor' (3rd party) */
  vendorId?: number;
  /** Branch or HQ (on behalf of branch): 'subcentre' | 'hq' – who the requisition is sent to */
  reqTo?: 'subcentre' | 'hq';
}

export interface RequisitionItemResponse {
  id: number;
  requisitionId: number;
  productId: number;
  quantity: number;
  unitPrice?: number;
  createdAt: string;
}

/** Status flow: draft → pending_ack_request_to → in_progress → dispatch → in_transit → delivered → pending_ack_receive → completed */
export const REQUISITION_STATUS = {
  DRAFT: 'draft',
  PENDING_ACK_REQUEST_TO: 'pending_ack_request_to',
  IN_PROGRESS: 'in_progress',
  DISPATCH: 'dispatch',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
  PENDING_ACK_RECEIVE: 'pending_ack_receive',
  COMPLETED: 'completed',
} as const;

export interface RequisitionResponse {
  id: number;
  fromEntityType: string;
  fromBranchId?: number;
  fromSubcentreId?: number;
  fromVendorId?: number;
  toEntityType: string;
  toSubcentreId?: number;
  createdByUserId?: number;
  status: string;
  reference?: string;
  invoiceNum?: string;
  invoiceDate?: string;
  remarks?: string;
  adjustment?: number;
  createdAt: string;
  updatedAt: string;
  acknowledgedAt?: string;
  acknowledgedByUserId?: number;
  dispatchedAt?: string;
  inTransitAt?: string;
  deliveredAt?: string;
  receivedAckAt?: string;
  receivedAckByUserId?: number;
  items?: RequisitionItemResponse[];
  /** Display: Branch/Subcentre/Vendor code, name and address */
  fromBranchCode?: string;
  fromBranchName?: string;
  fromBranchAddress?: string;
  fromBranchDeliveryAddress?: string;
  fromSubcentreCode?: string;
  fromSubcentreName?: string;
  fromSubcentreAddress?: string;
  fromVendorCode?: string;
  fromVendorName?: string;
  toSubcentreCode?: string;
  toSubcentreName?: string;
  toSubcentreAddress?: string;
  toSubcentreDeliveryAddress?: string;
}

export const createRequisition = async (data: RequisitionCreatePayload): Promise<RequisitionResponse> => {
  return requestHandler.post<RequisitionResponse>('/api/v1/requisitions', data);
};

/** HQ only: create vendor→HQ stock in with completed status (no acknowledge flow). */
export interface DirectStockInCreatePayload {
  vendorId: number;
  items: RequisitionItemCreate[];
  remarks?: string;
  adjustment?: number;
}

export const createDirectStockInRequisition = async (
  data: DirectStockInCreatePayload
): Promise<RequisitionResponse> => {
  const raw = await requestHandler.post<RequisitionResponse | Record<string, unknown>>(
    '/api/v1/requisitions/direct-stock-in',
    data
  );
  if (raw && typeof (raw as Record<string, unknown>).from_entity_type !== 'undefined') {
    return normalizeRequisition(raw as Record<string, unknown>);
  }
  return raw as RequisitionResponse;
};

export interface PaginatedRequisitionResponse {
  items: RequisitionResponse[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
}

/** Raw API response uses snake_case; normalize to camelCase for the app. */
function normalizeRequisitionItem(raw: Record<string, unknown>): RequisitionItemResponse {
  return {
    id: raw.id as number,
    requisitionId: (raw.requisition_id ?? raw.requisitionId) as number,
    productId: (raw.product_id ?? raw.productId) as number,
    quantity: raw.quantity as number,
    unitPrice: (raw.unit_price ?? raw.unitPrice) as number | undefined,
    createdAt: (raw.created_at ?? raw.createdAt) as string,
  };
}

function normalizeRequisition(raw: Record<string, unknown>): RequisitionResponse {
  const items = raw.items as Record<string, unknown>[] | undefined;
  return {
    id: raw.id as number,
    fromEntityType: (raw.from_entity_type ?? raw.fromEntityType) as string,
    fromBranchId: (raw.from_branch_id ?? raw.fromBranchId) as number | undefined,
    fromSubcentreId: (raw.from_subcentre_id ?? raw.fromSubcentreId) as number | undefined,
    fromVendorId: (raw.from_vendor_id ?? raw.fromVendorId) as number | undefined,
    toEntityType: (raw.to_entity_type ?? raw.toEntityType) as string,
    toSubcentreId: (raw.to_subcentre_id ?? raw.toSubcentreId) as number | undefined,
    createdByUserId: (raw.created_by_user_id ?? raw.createdByUserId) as number | undefined,
    status: raw.status as string,
    reference: (raw.reference as string) ?? undefined,
    invoiceNum: (raw.invoice_num ?? raw.invoiceNum) as string | undefined,
    invoiceDate: (raw.invoice_date ?? raw.invoiceDate) as string | undefined,
    remarks: raw.remarks as string | undefined,
    adjustment: raw.adjustment as number | undefined,
    createdAt: (raw.created_at ?? raw.createdAt) as string,
    updatedAt: (raw.updated_at ?? raw.updatedAt) as string,
    acknowledgedAt: (raw.acknowledged_at ?? raw.acknowledgedAt) as string | undefined,
    acknowledgedByUserId: (raw.acknowledged_by_user_id ?? raw.acknowledgedByUserId) as number | undefined,
    dispatchedAt: (raw.dispatched_at ?? raw.dispatchedAt) as string | undefined,
    inTransitAt: (raw.in_transit_at ?? raw.inTransitAt) as string | undefined,
    deliveredAt: (raw.delivered_at ?? raw.deliveredAt) as string | undefined,
    receivedAckAt: (raw.received_ack_at ?? raw.receivedAckAt) as string | undefined,
    receivedAckByUserId: (raw.received_ack_by_user_id ?? raw.receivedAckByUserId) as number | undefined,
    items: Array.isArray(items) ? items.map(normalizeRequisitionItem) : undefined,
    fromBranchCode: (raw.from_branch_code ?? raw.fromBranchCode) as string | undefined,
    fromBranchName: (raw.from_branch_name ?? raw.fromBranchName) as string | undefined,
    fromBranchAddress: (raw.from_branch_address ?? raw.fromBranchAddress) as string | undefined,
    fromBranchDeliveryAddress: (raw.from_branch_delivery_address ?? raw.fromBranchDeliveryAddress) as string | undefined,
    fromSubcentreCode: (raw.from_subcentre_code ?? raw.fromSubcentreCode) as string | undefined,
    fromSubcentreName: (raw.from_subcentre_name ?? raw.fromSubcentreName) as string | undefined,
    fromSubcentreAddress: (raw.from_subcentre_address ?? raw.fromSubcentreAddress) as string | undefined,
    fromVendorCode: (raw.from_vendor_code ?? raw.fromVendorCode) as string | undefined,
    fromVendorName: (raw.from_vendor_name ?? raw.fromVendorName) as string | undefined,
    toSubcentreCode: (raw.to_subcentre_code ?? raw.toSubcentreCode) as string | undefined,
    toSubcentreName: (raw.to_subcentre_name ?? raw.toSubcentreName) as string | undefined,
    toSubcentreAddress: (raw.to_subcentre_address ?? raw.toSubcentreAddress) as string | undefined,
    toSubcentreDeliveryAddress: (raw.to_subcentre_delivery_address ?? raw.toSubcentreDeliveryAddress) as string | undefined,
  };
}

const DEFAULT_PAGE_SIZE = 20;

export const getRequisitions = async (params?: {
  /** Integer PK or server-accepted string (digits or public UUID); passed as query param */
  from_branch_id?: number | string;
  from_subcentre_id?: number | string;
  from_vendor_id?: number;
  to_subcentre_id?: number | string;
  from_entity_type?: string;
  to_entity_type?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedRequisitionResponse> => {
  const searchParams = new URLSearchParams();
  if (params?.from_branch_id != null) searchParams.set('from_branch_id', String(params.from_branch_id));
  if (params?.from_subcentre_id != null) searchParams.set('from_subcentre_id', String(params.from_subcentre_id));
  if (params?.from_vendor_id != null) searchParams.set('from_vendor_id', String(params.from_vendor_id));
  if (params?.to_subcentre_id != null) searchParams.set('to_subcentre_id', String(params.to_subcentre_id));
  if (params?.from_entity_type) searchParams.set('from_entity_type', params.from_entity_type);
  if (params?.to_entity_type) searchParams.set('to_entity_type', params.to_entity_type);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.search?.trim()) searchParams.set('search', params.search.trim());
  searchParams.set('page', String(params?.page ?? 1));
  searchParams.set('limit', String(capPageSize(params?.limit ?? DEFAULT_PAGE_SIZE)));
  const q = searchParams.toString();
  const res = await requestHandler.get<PaginatedRequisitionResponse>(`/api/v1/requisitions?${q}`);
  const items = Array.isArray(res.items)
    ? (res.items as unknown as Record<string, unknown>[]).map(normalizeRequisition)
    : [];
  return { ...res, items };
};

export interface RequisitionUpdatePayload {
  remarks?: string;
  adjustment?: number;
  items?: RequisitionItemCreate[];
}

export const updateRequisition = async (
  requisitionId: RequisitionIdentifier,
  data: RequisitionUpdatePayload
): Promise<RequisitionResponse> => {
  return requestHandler.patch<RequisitionResponse>(`/api/v1/requisitions/${requisitionId}`, data);
};

export const getRequisitionById = async (requisitionId: RequisitionIdentifier): Promise<RequisitionResponse> => {
  const raw = await requestHandler.get<RequisitionResponse | Record<string, unknown>>(
    `/api/v1/requisitions/${requisitionId}`
  );
  if (raw && typeof (raw as Record<string, unknown>).from_entity_type !== 'undefined') {
    return normalizeRequisition(raw as Record<string, unknown>);
  }
  return raw as RequisitionResponse;
};

export const submitRequisition = async (requisitionId: RequisitionIdentifier): Promise<RequisitionResponse> => {
  return requestHandler.post<RequisitionResponse>(`/api/v1/requisitions/${requisitionId}/submit`);
};

export const acknowledgeRequest = async (requisitionId: RequisitionIdentifier): Promise<RequisitionResponse> => {
  return requestHandler.post<RequisitionResponse>(`/api/v1/requisitions/${requisitionId}/acknowledge-request`);
};

export const markRequisitionDelivered = async (requisitionId: RequisitionIdentifier): Promise<RequisitionResponse> => {
  return requestHandler.post<RequisitionResponse>(`/api/v1/requisitions/${requisitionId}/mark-delivered`);
};

/** Available qty per product for the recipient fulfilling this requisition (product id → qty). */
export const getRecipientAvailableStock = async (
  requisitionId: RequisitionIdentifier
): Promise<Record<number, number>> => {
  const raw = await requestHandler.get<Record<string, number>>(
    `/api/v1/requisitions/${requisitionId}/recipient-available-stock`
  );
  const out: Record<number, number> = {};
  for (const [k, v] of Object.entries(raw ?? {})) {
    const pid = Number(k);
    if (!Number.isNaN(pid)) out[pid] = Number(v) || 0;
  }
  return out;
};

export const updateRequisitionStatus = async (
  requisitionId: RequisitionIdentifier,
  status: 'dispatch' | 'in_transit' | 'delivered'
): Promise<RequisitionResponse> => {
  return requestHandler.patch<RequisitionResponse>(`/api/v1/requisitions/${requisitionId}/status`, { status });
};

export const acknowledgeReceive = async (requisitionId: RequisitionIdentifier): Promise<RequisitionResponse> => {
  return requestHandler.post<RequisitionResponse>(`/api/v1/requisitions/${requisitionId}/acknowledge-receive`);
};
