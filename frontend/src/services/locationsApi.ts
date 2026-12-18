/**
 * Locations API Service
 * Handles all location-related API calls (Countries, States, Districts, Postal Codes)
 */
import { capPageSize } from '../constants/api';
import { requestHandler } from '../utils/requestHandler';

export interface Country {
  /** Public UUID (API field name `id`; integer PK is internal only). */
  id: string;
  name: string;
  currency: string;
  slug?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface State {
  id: string;
  country_id: number;
  name: string;
  slug?: string;
  status: string;
  created_at: string;
  updated_at: string;
  /** Present when API includes nested country (list/detail). */
  country?: Country;
}

export interface District {
  id: string;
  state_id: number;
  name: string;
  slug?: string;
  status: string;
  created_at: string;
  updated_at: string;
  state?: State;
}

export interface PostalCode {
  id: string;
  district_id: number;
  code: string;
  name?: string;
  slug?: string;
  status: string;
  created_at: string;
  updated_at: string;
  district?: District;
}

export interface CountryCreate {
  name: string;
  currency: string;
  slug?: string;
  status?: string;
}

export interface CountryUpdate {
  name?: string;
  currency?: string;
  slug?: string;
  status?: string;
}

export interface StateCreate {
  country_id: string;
  name: string;
  slug?: string;
  status?: string;
}

export interface StateUpdate {
  country_id?: string;
  name?: string;
  slug?: string;
  status?: string;
}

export interface DistrictCreate {
  state_id: string;
  name: string;
  slug?: string;
  status?: string;
}

export interface DistrictUpdate {
  state_id?: string;
  name?: string;
  slug?: string;
  status?: string;
}

export interface PostalCodeCreate {
  district_id: string;
  code: string;
  name?: string;
  slug?: string;
  status?: string;
}

export interface PostalCodeUpdate {
  district_id?: string;
  code?: string;
  name?: string;
  slug?: string;
  status?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
  skip?: number;
  take?: number;
}

/**
 * Countries
 */
export const getCountries = async (
  page: number = 1,
  limit: number = 20,
  include_states: boolean = false,
  search?: string
): Promise<Country[] | PaginatedResponse<Country>> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', capPageSize(limit).toString());
  params.append('include_states', include_states.toString());
  if (search?.trim()) {
    params.append('search', search.trim());
  }
  return requestHandler.get<Country[] | PaginatedResponse<Country>>(`/api/v1/locations/countries?${params.toString()}`);
};

export const getCountryById = async (countryId: string): Promise<Country> => {
  return requestHandler.get<Country>(`/api/v1/locations/countries/${countryId}`);
};

export const createCountry = async (data: CountryCreate): Promise<Country> => {
  return requestHandler.post<Country>('/api/v1/locations/countries', data);
};

export const updateCountry = async (countryId: string, data: CountryUpdate): Promise<Country> => {
  return requestHandler.put<Country>(`/api/v1/locations/countries/${countryId}`, data);
};

export const deleteCountry = async (countryId: string): Promise<void> => {
  return requestHandler.delete(`/api/v1/locations/countries/${countryId}`);
};

/**
 * States
 */
export const getStates = async (
  page: number = 1,
  limit: number = 20,
  countryId?: string,
  search?: string
): Promise<State[] | PaginatedResponse<State>> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', capPageSize(limit).toString());
  if (countryId) {
    params.append('country_id', countryId);
  }
  if (search?.trim()) {
    params.append('search', search.trim());
  }
  return requestHandler.get<State[] | PaginatedResponse<State>>(`/api/v1/locations/states?${params.toString()}`);
};

export const getStateById = async (stateId: string): Promise<State> => {
  return requestHandler.get<State>(`/api/v1/locations/states/${stateId}`);
};

export const createState = async (data: StateCreate): Promise<State> => {
  return requestHandler.post<State>('/api/v1/locations/states', data);
};

export const updateState = async (stateId: string, data: StateUpdate): Promise<State> => {
  return requestHandler.put<State>(`/api/v1/locations/states/${stateId}`, data);
};

export const deleteState = async (stateId: string): Promise<void> => {
  return requestHandler.delete(`/api/v1/locations/states/${stateId}`);
};

/**
 * Districts
 */
export const getDistricts = async (
  page: number = 1,
  limit: number = 20,
  stateId?: string,
  search?: string
): Promise<District[] | PaginatedResponse<District>> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', capPageSize(limit).toString());
  if (stateId) {
    params.append('state_id', stateId);
  }
  if (search?.trim()) {
    params.append('search', search.trim());
  }
  return requestHandler.get<District[] | PaginatedResponse<District>>(`/api/v1/locations/districts?${params.toString()}`);
};

export const getDistrictById = async (districtId: string): Promise<District> => {
  return requestHandler.get<District>(`/api/v1/locations/districts/${districtId}`);
};

export const createDistrict = async (data: DistrictCreate): Promise<District> => {
  return requestHandler.post<District>('/api/v1/locations/districts', data);
};

export const updateDistrict = async (districtId: string, data: DistrictUpdate): Promise<District> => {
  return requestHandler.put<District>(`/api/v1/locations/districts/${districtId}`, data);
};

export const deleteDistrict = async (districtId: string): Promise<void> => {
  return requestHandler.delete(`/api/v1/locations/districts/${districtId}`);
};

/**
 * Postal Codes
 */
export const getPostalCodes = async (
  page: number = 1,
  limit: number = 20,
  districtId?: string,
  search?: string
): Promise<PostalCode[] | PaginatedResponse<PostalCode>> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', capPageSize(limit).toString());
  if (districtId) {
    params.append('district_id', districtId);
  }
  if (search?.trim()) {
    params.append('search', search.trim());
  }
  return requestHandler.get<PostalCode[] | PaginatedResponse<PostalCode>>(`/api/v1/locations/postal-codes?${params.toString()}`);
};

export const getPostalCodeById = async (postalCodeId: string): Promise<PostalCode> => {
  return requestHandler.get<PostalCode>(`/api/v1/locations/postal-codes/${postalCodeId}`);
};

export const createPostalCode = async (data: PostalCodeCreate): Promise<PostalCode> => {
  return requestHandler.post<PostalCode>('/api/v1/locations/postal-codes', data);
};

export const updatePostalCode = async (postalCodeId: string, data: PostalCodeUpdate): Promise<PostalCode> => {
  return requestHandler.put<PostalCode>(`/api/v1/locations/postal-codes/${postalCodeId}`, data);
};

export const deletePostalCode = async (postalCodeId: string): Promise<void> => {
  return requestHandler.delete(`/api/v1/locations/postal-codes/${postalCodeId}`);
};

// Export API object for convenience
export const locationsApi = {
  // Countries
  getCountries,
  getCountryById,
  createCountry,
  updateCountry,
  deleteCountry,
  // States
  getStates,
  getStateById,
  createState,
  updateState,
  deleteState,
  // Districts
  getDistricts,
  getDistrictById,
  createDistrict,
  updateDistrict,
  deleteDistrict,
  // Postal Codes
  getPostalCodes,
  getPostalCodeById,
  createPostalCode,
  updatePostalCode,
  deletePostalCode,
};
