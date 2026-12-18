import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getUsers, type User } from '../../services/usersApi';

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

interface UsersState {
  users: {
    data: User[];
    loading: boolean;
    error: string | null;
    pagination: PaginationMeta | null;
  };
}

const initialState: UsersState = {
  users: {
    data: [],
    loading: false,
    error: null,
    pagination: null,
  },
};

// Async thunks
export const fetchUsers = createAsyncThunk(
  'users/fetchUsers',
  async (params: { page?: number; limit?: number; include_roles?: boolean } = {}) => {
    const { page = 1, limit = 20, include_roles = true } = params;
    const response = await getUsers(page, limit, include_roles);
    return response;
  }
);

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    clearUsers: (state) => {
      state.users.data = [];
      state.users.pagination = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.users.loading = true;
        state.users.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.users.loading = false;
        const payload = action.payload as any;
        if (payload && 'items' in payload) {
          state.users.data = payload.items;
          state.users.pagination = {
            page: payload.page,
            limit: payload.take,
            total: payload.total,
            total_pages: payload.total_pages,
          };
        } else {
          state.users.data = payload as User[];
          state.users.pagination = null;
        }
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.users.loading = false;
        state.users.error = action.error.message || 'Failed to fetch users';
      });
  },
});

export const { clearUsers } = usersSlice.actions;
export default usersSlice.reducer;
