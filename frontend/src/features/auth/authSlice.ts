import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { UserResponse } from '../../services/authApi';

interface AuthState {
  isAuthenticated: boolean;
  user: UserResponse | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  status: 'idle',
  error: null,
};

interface LoginPayload {
  email: string;
  password: string;
}

import { authApi } from '../../services/authApi';

export const login = createAsyncThunk(
  'auth/login',
  async (payload: LoginPayload, { rejectWithValue, dispatch }) => {
    try {
      const data = await authApi.login(payload);
      // After successful login, fetch user data
      try {
        const userData = await authApi.getCurrentUser();
        dispatch(setUser(userData));
      } catch (userError) {
        console.error('Failed to fetch user after login:', userError);
        // Don't fail login if user fetch fails, it will be fetched by PrivateRoute
      }
      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed. Please try again.';
      return rejectWithValue(message);
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.isAuthenticated = false;
      state.user = null;
      state.status = 'idle';
      state.error = null;
    },
    setAuthenticated(state, action) {
      state.isAuthenticated = action.payload;
    },
    setUser(state, action) {
      state.user = action.payload;
      state.isAuthenticated = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(login.fulfilled, (state) => {
        state.status = 'succeeded';
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'failed';
        state.isAuthenticated = false;
        state.error =
          (action.payload as string) ||
          action.error.message ||
          'Login failed.';
      });
  },
});

export const { logout, setAuthenticated, setUser } = authSlice.actions;
export const authReducer = authSlice.reducer;


