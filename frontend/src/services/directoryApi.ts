/**
 * Directory API Service
 * Handles all directory-related API calls (Zones, Sub-Centres, Branches)
 */
import { capPageSize } from '../constants/api';
import { requestHandler } from '../utils/requestHandler';
import type { State } from './locationsApi';

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
  skip?: number;
  take?: number;
}

export interface Zone {
  id: string;
  state_id: number;
  code?: string;
  name: string;
  status: string;
  created_at: string;
  updated_at: string;
  incharge_name?: string;
  incharge_mobile1?: string;
  incharge_mobile2?: string;
  incharge_email?: string;
  state?: State;
}

export interface SubCentre {
  id: string;
  zone_id: number;
  code?: string;
  name: string;
  username?: string;
  status: string;
  created_at: string;
  updated_at: string;
  incharge_name?: string;
  incharge_mobile1?: string;
  incharge_mobile2?: string;
  incharge_email?: string;
  address?: string;
  delivery_address?: string;
  approved_by_finance?: string;
  zone?: Zone;
}

export interface Branch {
  id: string;
  sub_centre_id: number;
  code?: string;
  name: string;
  username?: string;
  status: string;
  created_at: string;
  updated_at: string;
  incharge_name?: string;
  incharge_mobile1?: string;
  incharge_mobile2?: string;
  incharge_email?: string;
  address?: string;
  incharge_address?: string;
  delivery_address?: string;
  bhawan?: string;
  approved_by_finance?: string;
  sub_centre?: SubCentre;
}

export interface ZoneCreate {
  state_id: string;
  code?: string;
  name: string;
  status?: string;
  inchargeName?: string;
  inchargeMobile1?: string;
  inchargeMobile2?: string;
  inchargeEmail?: string;
}

export interface ZoneUpdate {
  state_id?: string;
  code?: string;
  name?: string;
  status?: string;
  inchargeName?: string;
  inchargeMobile1?: string;
  inchargeMobile2?: string;
  inchargeEmail?: string;
}

export interface SubCentreCreate {
  zone_id: string;
  code?: string;
  name: string;
  username?: string;
  password?: string;
  status?: string;
  inchargeName?: string;
  inchargeMobile1?: string;
  inchargeMobile2?: string;
  inchargeEmail?: string;
  contactName?: string;
  contactMobile?: string;
  contactEmail?: string;
  address?: string;
  deliveryAddress?: string;
  dispatchType?: string;
  remarks?: string;
  passStatus?: string;
  approvedByFinance?: string;
}

export interface SubCentreUpdate {
  zone_id?: string;
  code?: string;
  name?: string;
  username?: string;
  password?: string;
  status?: string;
  inchargeName?: string;
  inchargeMobile1?: string;
  inchargeMobile2?: string;
  inchargeEmail?: string;
  contactName?: string;
  contactMobile?: string;
  contactEmail?: string;
  address?: string;
  deliveryAddress?: string;
  dispatchType?: string;
  remarks?: string;
  passStatus?: string;
  approvedByFinance?: string;
}

export interface BranchCreate {
  sub_centre_id: string;
  code?: string;
  name: string;
  username?: string;
  password?: string;
  status?: string;
  inchargeName?: string;
  inchargeMobile1?: string;
  inchargeMobile2?: string;
  inchargeEmail?: string;
  contactName?: string;
  contactMobile?: string;
  contactEmail?: string;
  contactName2?: string;
  contactMobile2?: string;
  contactEmail2?: string;
  address?: string;
  inchargeAddress?: string;
  deliveryAddress?: string;
  dispatchType?: string;
  sectorStatus?: string;
  bhawan?: string;
  remarks?: string;
  passStatus?: string;
  approvedByFinance?: string;
}

export interface BranchUpdate {
  sub_centre_id?: string;
  code?: string;
  name?: string;
  username?: string;
  password?: string;
  status?: string;
  inchargeName?: string;
  inchargeMobile1?: string;
  inchargeMobile2?: string;
  inchargeEmail?: string;
  contactName?: string;
  contactMobile?: string;
  contactEmail?: string;
  contactName2?: string;
  contactMobile2?: string;
  contactEmail2?: string;
  address?: string;
  inchargeAddress?: string;
  deliveryAddress?: string;
  dispatchType?: string;
  sectorStatus?: string;
  bhawan?: string;
  remarks?: string;
  passStatus?: string;
  approvedByFinance?: string;
}

/**
 * Zones
 */
export const getZones = async (
  page: number = 1,
  limit: number = 20,
  stateId?: string,
  search?: string
): Promise<Zone[] | PaginatedResponse<Zone>> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', capPageSize(limit).toString());
  if (stateId) {
    params.append('state_id', stateId);
  }
  if (search) {
    params.append('search', search);
  }
  return requestHandler.get<Zone[] | PaginatedResponse<Zone>>(`/api/v1/directory/zones?${params.toString()}`);
};

export const getZoneById = async (zoneId: string): Promise<Zone> => {
  return requestHandler.get<Zone>(`/api/v1/directory/zones/${zoneId}`);
};

export const createZone = async (data: ZoneCreate): Promise<Zone> => {
  return requestHandler.post<Zone>('/api/v1/directory/zones', data);
};

export const updateZone = async (zoneId: string, data: ZoneUpdate): Promise<Zone> => {
  return requestHandler.put<Zone>(`/api/v1/directory/zones/${zoneId}`, data);
};

export const deleteZone = async (zoneId: string): Promise<void> => {
  return requestHandler.delete(`/api/v1/directory/zones/${zoneId}`);
};

/**
 * Sub-Centres
 */
export const getSubCentres = async (
  page: number = 1,
  limit: number = 20,
  zoneId?: string,
  search?: string
): Promise<SubCentre[] | PaginatedResponse<SubCentre>> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', capPageSize(limit).toString());
  if (zoneId) {
    params.append('zone_id', zoneId);
  }
  if (search) {
    params.append('search', search);
  }
  return requestHandler.get<SubCentre[] | PaginatedResponse<SubCentre>>(`/api/v1/directory/sub-centres?${params.toString()}`);
};

export const getSubCentreById = async (subCentreId: string): Promise<SubCentre> => {
  return requestHandler.get<SubCentre>(`/api/v1/directory/sub-centres/${subCentreId}`);
};

export const createSubCentre = async (data: SubCentreCreate): Promise<SubCentre> => {
  return requestHandler.post<SubCentre>('/api/v1/directory/sub-centres', data);
};

export const updateSubCentre = async (subCentreId: string, data: SubCentreUpdate): Promise<SubCentre> => {
  return requestHandler.put<SubCentre>(`/api/v1/directory/sub-centres/${subCentreId}`, data);
};

export const deleteSubCentre = async (subCentreId: string): Promise<void> => {
  return requestHandler.delete(`/api/v1/directory/sub-centres/${subCentreId}`);
};

/**
 * Branches
 */
export const getBranches = async (
  page: number = 1,
  limit: number = 20,
  subCentreId?: string,
  search?: string
): Promise<Branch[] | PaginatedResponse<Branch>> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', capPageSize(limit).toString());
  if (subCentreId) {
    params.append('sub_centre_id', subCentreId);
  }
  if (search) {
    params.append('search', search);
  }
  return requestHandler.get<Branch[] | PaginatedResponse<Branch>>(`/api/v1/directory/branches?${params.toString()}`);
};

export const getBranchById = async (branchId: string): Promise<Branch> => {
  return requestHandler.get<Branch>(`/api/v1/directory/branches/${branchId}`);
};

export const createBranch = async (data: BranchCreate): Promise<Branch> => {
  return requestHandler.post<Branch>('/api/v1/directory/branches', data);
};

export const updateBranch = async (branchId: string, data: BranchUpdate): Promise<Branch> => {
  return requestHandler.put<Branch>(`/api/v1/directory/branches/${branchId}`, data);
};

export const deleteBranch = async (branchId: string): Promise<void> => {
  return requestHandler.delete(`/api/v1/directory/branches/${branchId}`);
};

// Export API object for convenience
export const directoryApi = {
  // Zones
  getZones,
  getZoneById,
  createZone,
  updateZone,
  deleteZone,
  // Sub-Centres
  getSubCentres,
  getSubCentreById,
  createSubCentre,
  updateSubCentre,
  deleteSubCentre,
  // Branches
  getBranches,
  getBranchById,
  createBranch,
  updateBranch,
  deleteBranch,
};
