/**
 * Generic CRUD Hook
 * Provides reusable CRUD operations for any entity
 */
import { useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useApiErrorHandler } from './useApiErrorHandler';
import type { RootState } from '../app/store';

export interface CrudConfig<T, TCreate, TUpdate> {
  loadFn: () => Promise<T[]>;
  createFn?: (data: TCreate) => Promise<T>;
  updateFn?: (id: number, data: TUpdate) => Promise<T>;
  deleteFn?: (id: number) => Promise<void>;
  requiresAuth?: boolean;
}

export interface CrudState<T> {
  items: T[];
  loading: boolean;
  error: string | null;
  selectedItem: T | null;
  showCreateModal: boolean;
  showEditModal: boolean;
  showDeleteModal: boolean;
}

export interface CrudActions<T> {
  loadItems: () => Promise<void>;
  handleCreate: (data: any) => Promise<void>;
  handleUpdate: (id: number, data: any) => Promise<void>;
  handleDelete: (id: number) => Promise<void>;
  setSelectedItem: (item: T | null) => void;
  setShowCreateModal: (show: boolean) => void;
  setShowEditModal: (show: boolean) => void;
  setShowDeleteModal: (show: boolean) => void;
  resetModals: () => void;
}

export const useCrud = <T extends { id: number }, TCreate, TUpdate>(
  config: CrudConfig<T, TCreate, TUpdate>
): [CrudState<T>, CrudActions<T>] => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { handleError } = useApiErrorHandler();
  
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<T | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const loadItems = useCallback(async () => {
    if (config.requiresAuth && (!isAuthenticated || !user)) {
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      const data = await config.loadFn();
      setItems(data);
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to load data');
      }
    } finally {
      setLoading(false);
    }
  }, [config.loadFn, config.requiresAuth, isAuthenticated, user, handleError]);

  const handleCreate = useCallback(async (data: TCreate) => {
    if (!config.createFn) {
      throw new Error('Create function not provided');
    }
    
    try {
      setError(null);
      await config.createFn(data);
      await loadItems();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to create item');
        throw err;
      }
    }
  }, [config.createFn, loadItems, handleError]);

  const handleUpdate = useCallback(async (id: number, data: TUpdate) => {
    if (!config.updateFn) {
      throw new Error('Update function not provided');
    }
    
    try {
      setError(null);
      await config.updateFn(id, data);
      await loadItems();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to update item');
        throw err;
      }
    }
  }, [config.updateFn, loadItems, handleError]);

  const handleDelete = useCallback(async (id: number) => {
    if (!config.deleteFn) {
      throw new Error('Delete function not provided');
    }
    
    try {
      setError(null);
      await config.deleteFn(id);
      await loadItems();
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to delete item');
        throw err;
      }
    }
  }, [config.deleteFn, loadItems, handleError]);

  const resetModals = useCallback(() => {
    setShowCreateModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setSelectedItem(null);
  }, []);

  const state: CrudState<T> = {
    items,
    loading,
    error,
    selectedItem,
    showCreateModal,
    showEditModal,
    showDeleteModal,
  };

  const actions: CrudActions<T> = {
    loadItems,
    handleCreate,
    handleUpdate,
    handleDelete,
    setSelectedItem,
    setShowCreateModal,
    setShowEditModal,
    setShowDeleteModal,
    resetModals,
  };

  return [state, actions];
};
