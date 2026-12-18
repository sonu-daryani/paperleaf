import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  getCountries,
  getStates,
  getDistricts,
  getPostalCodes,
  type Country,
  type State,
  type District,
  type PostalCode,
} from '../../services/locationsApi';

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

interface LocationsState {
  countries: {
    data: Country[];
    loading: boolean;
    error: string | null;
    pagination: PaginationMeta | null;
  };
  states: {
    data: State[];
    loading: boolean;
    error: string | null;
    pagination: PaginationMeta | null;
    filters: {
      countryId?: string;
    };
  };
  districts: {
    data: District[];
    loading: boolean;
    error: string | null;
    pagination: PaginationMeta | null;
    filters: {
      stateId?: string;
    };
  };
  postalCodes: {
    data: PostalCode[];
    loading: boolean;
    error: string | null;
    pagination: PaginationMeta | null;
    filters: {
      districtId?: string;
    };
  };
}

const initialState: LocationsState = {
  countries: {
    data: [],
    loading: false,
    error: null,
    pagination: null,
  },
  states: {
    data: [],
    loading: false,
    error: null,
    pagination: null,
    filters: {},
  },
  districts: {
    data: [],
    loading: false,
    error: null,
    pagination: null,
    filters: {},
  },
  postalCodes: {
    data: [],
    loading: false,
    error: null,
    pagination: null,
    filters: {},
  },
};

// Async thunks
export const fetchCountries = createAsyncThunk(
  'locations/fetchCountries',
  async (params: { page?: number; limit?: number; include_states?: boolean; search?: string } = {}) => {
    const { page = 1, limit = 20, include_states = false, search } = params;
    const response = await getCountries(page, limit, include_states, search);
    return response;
  }
);

export const fetchStates = createAsyncThunk(
  'locations/fetchStates',
  async (params: { page?: number; limit?: number; countryId?: string; search?: string } = {}) => {
    const { page = 1, limit = 20, countryId, search } = params;
    const response = await getStates(page, limit, countryId, search);
    return { ...response, countryId, search };
  }
);

export const fetchDistricts = createAsyncThunk(
  'locations/fetchDistricts',
  async (params: { page?: number; limit?: number; stateId?: string; search?: string } = {}) => {
    const { page = 1, limit = 20, stateId, search } = params;
    const response = await getDistricts(page, limit, stateId, search);
    return { ...response, stateId, search };
  }
);

export const fetchPostalCodes = createAsyncThunk(
  'locations/fetchPostalCodes',
  async (params: { page?: number; limit?: number; districtId?: string; search?: string } = {}) => {
    const { page = 1, limit = 20, districtId, search } = params;
    const response = await getPostalCodes(page, limit, districtId, search);
    return { ...response, districtId, search };
  }
);

const locationsSlice = createSlice({
  name: 'locations',
  initialState,
  reducers: {
    clearCountries: (state) => {
      state.countries.data = [];
      state.countries.pagination = null;
    },
    clearStates: (state) => {
      state.states.data = [];
      state.states.pagination = null;
    },
    clearDistricts: (state) => {
      state.districts.data = [];
      state.districts.pagination = null;
    },
    clearPostalCodes: (state) => {
      state.postalCodes.data = [];
      state.postalCodes.pagination = null;
    },
  },
  extraReducers: (builder) => {
    // Countries
    builder
      .addCase(fetchCountries.pending, (state) => {
        state.countries.loading = true;
        state.countries.error = null;
      })
      .addCase(fetchCountries.fulfilled, (state, action) => {
        state.countries.loading = false;
        const payload = action.payload as any;
        if (payload && 'items' in payload) {
          // Paginated response
          state.countries.data = payload.items;
          state.countries.pagination = {
            page: payload.page,
            limit: payload.take,
            total: payload.total,
            total_pages: payload.total_pages,
          };
        } else {
          // Non-paginated response (array)
          state.countries.data = payload as Country[];
          state.countries.pagination = null;
        }
      })
      .addCase(fetchCountries.rejected, (state, action) => {
        state.countries.loading = false;
        state.countries.error = action.error.message || 'Failed to fetch countries';
      });

    // States
    builder
      .addCase(fetchStates.pending, (state) => {
        state.states.loading = true;
        state.states.error = null;
      })
      .addCase(fetchStates.fulfilled, (state, action) => {
        state.states.loading = false;
        const payload = action.payload as any;
        if (payload && 'items' in payload) {
          state.states.data = payload.items;
          state.states.pagination = {
            page: payload.page,
            limit: payload.take,
            total: payload.total,
            total_pages: payload.total_pages,
          };
        } else {
          state.states.data = payload as State[];
          state.states.pagination = null;
        }
        if (payload.countryId !== undefined) {
          state.states.filters.countryId = payload.countryId;
        }
      })
      .addCase(fetchStates.rejected, (state, action) => {
        state.states.loading = false;
        state.states.error = action.error.message || 'Failed to fetch states';
      });

    // Districts
    builder
      .addCase(fetchDistricts.pending, (state) => {
        state.districts.loading = true;
        state.districts.error = null;
      })
      .addCase(fetchDistricts.fulfilled, (state, action) => {
        state.districts.loading = false;
        const payload = action.payload as any;
        if (payload && 'items' in payload) {
          state.districts.data = payload.items;
          state.districts.pagination = {
            page: payload.page,
            limit: payload.take,
            total: payload.total,
            total_pages: payload.total_pages,
          };
        } else {
          state.districts.data = payload as District[];
          state.districts.pagination = null;
        }
        if (payload.stateId !== undefined) {
          state.districts.filters.stateId = payload.stateId;
        }
      })
      .addCase(fetchDistricts.rejected, (state, action) => {
        state.districts.loading = false;
        state.districts.error = action.error.message || 'Failed to fetch districts';
      });

    // Postal Codes
    builder
      .addCase(fetchPostalCodes.pending, (state) => {
        state.postalCodes.loading = true;
        state.postalCodes.error = null;
      })
      .addCase(fetchPostalCodes.fulfilled, (state, action) => {
        state.postalCodes.loading = false;
        const payload = action.payload as any;
        if (payload && 'items' in payload) {
          state.postalCodes.data = payload.items;
          state.postalCodes.pagination = {
            page: payload.page,
            limit: payload.take,
            total: payload.total,
            total_pages: payload.total_pages,
          };
        } else {
          state.postalCodes.data = payload as PostalCode[];
          state.postalCodes.pagination = null;
        }
        if (payload.districtId !== undefined) {
          state.postalCodes.filters.districtId = payload.districtId;
        }
      })
      .addCase(fetchPostalCodes.rejected, (state, action) => {
        state.postalCodes.loading = false;
        state.postalCodes.error = action.error.message || 'Failed to fetch postal codes';
      });
  },
});

export const { clearCountries, clearStates, clearDistricts, clearPostalCodes } = locationsSlice.actions;
export default locationsSlice.reducer;
