import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { catalogueApi } from '../services/catalogueApi';
import type { Category } from '../services/catalogueApi';
import type { PaginatedResponse } from '../services/catalogueApi';
import { useApiErrorHandler } from '../hooks/useApiErrorHandler';
import { useDebounce } from '../hooks/useDebounce';
import { SEARCH_DEBOUNCE_MS } from '../hooks/useDebouncedSearch';
import { PermissionGuard } from '../components/PermissionGuard';
import { useAnyPermission } from '../hooks/usePermissions';
import { CATEGORY_PERMISSIONS } from '../utils/permissions';
import { Button } from '../components/atoms/Button';
import { TableRowActions } from '../components/molecules/TableRowActions';
import { Alert } from '../components/molecules/Alert';
import { Modal, ModalFooterButtons } from '../components/molecules/Modal';
import { CreateCategoryModal, EditCategoryModal } from '../features/catalogue/components/CategoryForms';
import { FallbackImage, DEFAULT_PRODUCT_IMAGE } from '../components/FallbackImage';
import { ListPagination } from '../components/molecules/ListPagination';
import { BackdropLoader } from '../components/atoms/BackdropLoader';
import { PageHeader } from '../components/page-layout';

const CATEGORY_PAGE_SIZE = 10;

function toCategoryItemsAndTotal(
  data: Category[] | PaginatedResponse<Category>
): { items: Category[]; total: number } {
  if (Array.isArray(data)) {
    return { items: data, total: data.length };
  }
  const res = data as PaginatedResponse<Category>;
  return {
    items: res?.items ?? [],
    total: res?.total ?? 0,
  };
}

const DEFAULT_CATEGORY_IMAGE = DEFAULT_PRODUCT_IMAGE;

export const CategoriesPage = () => {
  const navigate = useNavigate();
  const canManage = useAnyPermission([CATEGORY_PERMISSIONS.WRITE, CATEGORY_PERMISSIONS.DELETE]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const debouncedSearchTerm = useDebounce(searchTerm, SEARCH_DEBOUNCE_MS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(CATEGORY_PAGE_SIZE);
  const [total, setTotal] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const { handleError } = useApiErrorHandler();
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await catalogueApi.getCategories(
        page,
        pageSize,
        false,
        debouncedSearchTerm || undefined
      );
      const { items, total: t } = toCategoryItemsAndTotal(data);
      setCategories(items);
      setTotal(t);
    } catch (err) {
      const errorMessage = handleError(err);
      if (errorMessage !== null) {
        setError(errorMessage || 'Failed to load categories');
      }
      setCategories([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, pageSize, debouncedSearchTerm]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearchTerm]);

  const handleDelete = async () => {
    if (!selectedCategory) return;
    try {
      await catalogueApi.deleteCategory(selectedCategory.id);
      setShowDeleteModal(false);
      setSelectedCategory(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  return (
    <PermissionGuard permission={CATEGORY_PERMISSIONS.READ} redirectToAccessDenied={true}>
      <div className="container pl-category-page">
        <PageHeader
          className="mb-3"
          title="Categories"
          actions={
            <PermissionGuard permission={CATEGORY_PERMISSIONS.WRITE}>
              <Button color="primary" onClick={() => setShowCreateModal(true)}>
                <i className="ti ti-plus mr-2" />
                Create Category
              </Button>
            </PermissionGuard>
          }
        />

        <div className="border-0 bg-primary-300 alert col-md-12 mx-auto py-2">
          <div className="row align-items-center">
            <div className="col-md-12">
              <form onSubmit={handleSearch} className="d-flex text-dark">
                <div className="pl-inline-filter col-12 me-2">
                  <label htmlFor="search" className="form-label">Search</label>
                  <input
                    type="text"
                    className="form-control pl-input"
                    placeholder="Search by name"
                    name="search"
                    id="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Button type="submit" variant="contained" color="secondary" size="small">
                    GO
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {error && <Alert message={error} className="mb-4" />}

        <section className="pl-category-page__grid-wrap pl-backdrop-host">
          <BackdropLoader open={loading} message="Loading categories…" minHeight="16rem" />
          {!(loading && categories.length === 0) && (
          <>
          <div className="pl-category-grid">
            {categories.map((category) => (
              <div key={category.id} className="pl-category-grid__item">
                <div className="card pl-category-card h-100">
                  <div className="card-body text-center">
                    <a
                      className="pl-category-card__link"
                      href={`/products?categoryId=${category.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/products?categoryId=${category.id}`);
                      }}
                    >
                      <span className="pl-category-card__media">
                        <FallbackImage
                          src={category.imageUrl || DEFAULT_CATEGORY_IMAGE}
                          className="pl-category-card__image"
                          alt={category.name}
                        />
                      </span>
                      <p className="pl-category-card__name">{category.name}</p>
                    </a>
                    {canManage && (
                      <div
                        className="mt-2"
                        onClick={(e) => e.preventDefault()}
                        onKeyDown={(e) => e.preventDefault()}
                        role="presentation"
                      >
                        <TableRowActions
                          iconSize="sm"
                          editPermission={CATEGORY_PERMISSIONS.WRITE}
                          deletePermission={CATEGORY_PERMISSIONS.DELETE}
                          onEdit={() => {
                            setSelectedCategory(category);
                            setShowEditModal(true);
                          }}
                          onDelete={() => {
                            setSelectedCategory(category);
                            setShowDeleteModal(true);
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {total > 0 && (
            <ListPagination
              className="pl-pagination--compact"
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          )}
          </>
          )}
        </section>

        {!loading && categories.length === 0 && (
          <div className="text-center py-4 text-muted">No categories found</div>
        )}
      </div>

      <CreateCategoryModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          loadData();
        }}
      />

      <EditCategoryModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedCategory(null);
        }}
        onSuccess={() => {
          setShowEditModal(false);
          setSelectedCategory(null);
          loadData();
        }}
        category={selectedCategory}
      />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedCategory(null);
        }}
        title="Delete Category"
        footer={
          <ModalFooterButtons
            onCancel={() => {
              setShowDeleteModal(false);
              setSelectedCategory(null);
            }}
            onConfirm={handleDelete}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>
          Are you sure you want to delete <strong>{selectedCategory?.name}</strong>? This action
          cannot be undone.
        </p>
      </Modal>
    </PermissionGuard>
  );
};
