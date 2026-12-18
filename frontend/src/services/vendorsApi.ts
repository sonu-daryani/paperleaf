/**
 * Vendors API (HQ only – 3rd party vendors for requisitions)
 */
import { requestHandler } from '../utils/requestHandler';
import { capPageSize } from '../constants/api';

export interface Vendor {
  id: number;
  code?: string | null;
  name: string;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  remarks?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface VendorCreate {
  code?: string;
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  remarks?: string;
  status?: string;
}

export interface VendorUpdate {
  code?: string;
  name?: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  remarks?: string;
  status?: string;
}

export interface PaginatedVendorResponse {
  items: Vendor[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
}

function normalizeVendor(raw: Record<string, unknown>): Vendor {
  return {
    id: raw.id as number,
    code: (raw.code as string) ?? null,
    name: (raw.name as string) ?? '',
    contact_person: (raw.contact_person as string) ?? null,
    phone: (raw.phone as string) ?? null,
    email: (raw.email as string) ?? null,
    address: (raw.address as string) ?? null,
    remarks: (raw.remarks as string) ?? null,
    status: (raw.status as string) ?? 'active',
    created_at: (raw.created_at as string) ?? '',
    updated_at: (raw.updated_at as string) ?? '',
  };
}

export const getVendors = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}): Promise<PaginatedVendorResponse> => {
  const search = new URLSearchParams();
  search.set('page', String(params?.page ?? 1));
  search.set('limit', String(capPageSize(params?.limit ?? 20)));
  if (params?.search) search.set('search', params.search);
  if (params?.status) search.set('status', params.status);
  const res = await requestHandler.get<PaginatedVendorResponse>(`/api/v1/vendors?${search.toString()}`);
  const items = Array.isArray(res.items) ? (res.items as unknown as Record<string, unknown>[]).map(normalizeVendor) : [];
  return { ...res, items };
};

/** List all active vendors (for dropdowns) */
export const getAllVendors = async (): Promise<Vendor[]> => {
  const res = await requestHandler.get<Vendor[] | PaginatedVendorResponse>('/api/v1/vendors/list-all');
  const arr = Array.isArray(res) ? res : (res as PaginatedVendorResponse).items ?? [];
  return (arr as unknown as Record<string, unknown>[]).map(normalizeVendor);
};

export const getVendorById = async (id: number): Promise<Vendor> => {
  const raw = await requestHandler.get<Record<string, unknown>>(`/api/v1/vendors/${id}`);
  return normalizeVendor(raw);
};

export const createVendor = async (data: VendorCreate): Promise<Vendor> => {
  const raw = await requestHandler.post<Record<string, unknown>>('/api/v1/vendors', data);
  return normalizeVendor(raw);
};

export const updateVendor = async (id: number, data: VendorUpdate): Promise<Vendor> => {
  const raw = await requestHandler.put<Record<string, unknown>>(`/api/v1/vendors/${id}`, data);
  return normalizeVendor(raw);
};

export const deleteVendor = async (id: number): Promise<void> => {
  await requestHandler.delete(`/api/v1/vendors/${id}`);
};
