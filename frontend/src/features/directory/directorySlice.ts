import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  getZones,
  getSubCentres,
  getBranches,
  type Zone,
  type SubCentre,
  type Branch,
} from '../../services/directoryApi';

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

interface DirectoryState {
  zones: {
    data: Zone[];
    loading: boolean;
    error: string | null;
    pagination: PaginationMeta | null;
    filters: {
      stateId?: string;
      search?: string;
    };
  };
  subCentres: {
    data: SubCentre[];
    loading: boolean;
    error: string | null;
    pagination: PaginationMeta | null;
    filters: {
      zoneId?: string;
    };
  };
  branches: {
    data: Branch[];
    loading: boolean;
    error: string | null;
    pagination: PaginationMeta | null;
    filters: {
      subCentreId?: string;
    };
  };
}

const initialState: DirectoryState = {
  zones: {
    data: [],
    loading: false,
    error: null,
    pagination: null,
    filters: {},
  },
  subCentres: {
    data: [],
    loading: false,
    error: null,
    pagination: null,
    filters: {},
  },
  branches: {
    data: [],
    loading: false,
    error: null,
    pagination: null,
    filters: {},
  },
};

// Async thunks
export const fetchZones = createAsyncThunk(
  'directory/fetchZones',
  async (params: { page?: number; limit?: number; stateId?: string; search?: string } = {}) => {
    const { page = 1, limit = 20, stateId, search } = params;
    const response = await getZones(page, limit, stateId, search);
    return { ...response, stateId, search };
  }
);

export const fetchSubCentres = createAsyncThunk(
  'directory/fetchSubCentres',
  async (params: { page?: number; limit?: number; zoneId?: string } = {}) => {
    const { page = 1, limit = 20, zoneId } = params;
    const response = await getSubCentres(page, limit, zoneId);
    return { ...response, zoneId };
  }
);

export const fetchBranches = createAsyncThunk(
  'directory/fetchBranches',
  async (params: { page?: number; limit?: number; subCentreId?: string } = {}) => {
    const { page = 1, limit = 20, subCentreId } = params;
    const response = await getBranches(page, limit, subCentreId);
    return { ...response, subCentreId };
  }
);

const directorySlice = createSlice({
  name: 'directory',
  initialState,
  reducers: {
    clearZones: (state) => {
      state.zones.data = [];
      state.zones.pagination = null;
    },
    clearSubCentres: (state) => {
      state.subCentres.data = [];
      state.subCentres.pagination = null;
    },
    clearBranches: (state) => {
      state.branches.data = [];
      state.branches.pagination = null;
    },
  },
  extraReducers: (builder) => {
    // Zones
    builder
      .addCase(fetchZones.pending, (state) => {
        state.zones.loading = true;
        state.zones.error = null;
      })
      .addCase(fetchZones.fulfilled, (state, action) => {
        state.zones.loading = false;
        const payload = action.payload as any;
        if (payload && 'items' in payload) {
          state.zones.data = payload.items;
          state.zones.pagination = {
            page: payload.page,
            limit: payload.take,
            total: payload.total,
            total_pages: payload.total_pages,
          };
        } else {
          state.zones.data = payload as Zone[];
          state.zones.pagination = null;
        }
        if (payload.stateId !== undefined) {
          state.zones.filters.stateId = payload.stateId;
        }
        if (payload.search !== undefined) {
          state.zones.filters.search = payload.search;
        }
      })
      .addCase(fetchZones.rejected, (state, action) => {
        state.zones.loading = false;
        state.zones.error = action.error.message || 'Failed to fetch zones';
      });

    // Sub-Centres
    builder
      .addCase(fetchSubCentres.pending, (state) => {
        state.subCentres.loading = true;
        state.subCentres.error = null;
      })
      .addCase(fetchSubCentres.fulfilled, (state, action) => {
        state.subCentres.loading = false;
        const payload = action.payload as any;
        if (payload && 'items' in payload) {
          state.subCentres.data = payload.items;
          state.subCentres.pagination = {
            page: payload.page,
            limit: payload.take,
            total: payload.total,
            total_pages: payload.total_pages,
          };
        } else {
          state.subCentres.data = payload as SubCentre[];
          state.subCentres.pagination = null;
        }
        if (payload.zoneId !== undefined) {
          state.subCentres.filters.zoneId = payload.zoneId;
        }
      })
      .addCase(fetchSubCentres.rejected, (state, action) => {
        state.subCentres.loading = false;
        state.subCentres.error = action.error.message || 'Failed to fetch sub-centres';
      });

    // Branches
    builder
      .addCase(fetchBranches.pending, (state) => {
        state.branches.loading = true;
        state.branches.error = null;
      })
      .addCase(fetchBranches.fulfilled, (state, action) => {
        state.branches.loading = false;
        const payload = action.payload as any;
        if (payload && 'items' in payload) {
          state.branches.data = payload.items;
          state.branches.pagination = {
            page: payload.page,
            limit: payload.take,
            total: payload.total,
            total_pages: payload.total_pages,
          };
        } else {
          state.branches.data = payload as Branch[];
          state.branches.pagination = null;
        }
        if (payload.subCentreId !== undefined) {
          state.branches.filters.subCentreId = payload.subCentreId;
        }
      })
      .addCase(fetchBranches.rejected, (state, action) => {
        state.branches.loading = false;
        state.branches.error = action.error.message || 'Failed to fetch branches';
      });
  },
});

export const { clearZones, clearSubCentres, clearBranches } = directorySlice.actions;
export default directorySlice.reducer;
