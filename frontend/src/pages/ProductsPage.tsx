import { useEffect, useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { catalogueApi } from '../services/catalogueApi';
import type { Product } from '../services/catalogueApi';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '../app/store';
import { addToCart } from '../features/cart/cartSlice';
import { PermissionGuard } from '../components/PermissionGuard';
import { useAnyPermission } from '../hooks/usePermissions';
import { PRODUCT_PERMISSIONS } from '../utils/permissions';
import { useDebounce } from '../hooks/useDebounce';
import { SEARCH_DEBOUNCE_MS } from '../hooks/useDebouncedSearch';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { TableRowActions } from '../components/molecules/TableRowActions';
import { Button } from '../components/atoms/Button';
import { BackdropLoader } from '../components/atoms/BackdropLoader';
import { Modal, ModalFooterButtons } from '../components/molecules/Modal';
import { CreateProductModal, EditProductModal } from '../features/catalogue/components/ProductForms';
import { FallbackImage, DEFAULT_PRODUCT_IMAGE } from '../components/FallbackImage';
import { PageHeader } from '../components/page-layout';

export const ProductsPage = () => {
  return (
    <PermissionGuard permission={PRODUCT_PERMISSIONS.READ} redirectToAccessDenied={true}>
      <ProductsPageContent />
    </PermissionGuard>
  );
};

const ProductsPageContent = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryId = searchParams.get('categoryId');
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const canManage = useAnyPermission([PRODUCT_PERMISSIONS.WRITE, PRODUCT_PERMISSIONS.DELETE]);
  const [products, setProducts] = useState<Product[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const debouncedSearchTerm = useDebounce(searchTerm, SEARCH_DEBOUNCE_MS);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (!categoryId) {
      setCategoryName(null);
      return;
    }
    catalogueApi
      .getCategory(categoryId)
      .then((cat) => setCategoryName(cat.name))
      .catch(() => setCategoryName(null));
  }, [categoryId]);

  const refetchProducts = async () => {
    try {
      setLoading(true);
      const currentPage = parseInt(searchParams.get('page') || '1');
        const data = await catalogueApi.getProducts(
        categoryId || undefined,
        true,
        currentPage,
        pagination.limit,
        debouncedSearchTerm || undefined
      );
      setProducts(data?.items ?? []);
      setPagination({
        page: data.page ?? 1,
        limit: data.take ?? pagination.limit,
        total: data.total ?? 0,
        totalPages: data.total_pages ?? 1,
      });
      const initialQuantities: Record<string, number> = {};
      data.items.forEach((product) => {
        initialQuantities[product.id] = (quantities[product.id] ?? 0);
      });
      setQuantities((prev) => ({ ...prev, ...initialQuantities }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const currentPage = parseInt(searchParams.get('page') || '1');
        const data = await catalogueApi.getProducts(
        categoryId || undefined,
          true,
          currentPage,
          pagination.limit,
          debouncedSearchTerm || undefined
        );
        setProducts(data?.items ?? []);
        setPagination({
          page: data.page ?? 1,
          limit: data.take ?? pagination.limit,
          total: data.total ?? 0,
          totalPages: data.total_pages ?? 1,
        });
        const initialQuantities: Record<string, number> = {};
        data.items.forEach((product) => {
          initialQuantities[product.id] = 0;
        });
        setQuantities(initialQuantities);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load products');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [categoryId, searchParams, debouncedSearchTerm, pagination.limit]);

  const handleDeleteProduct = async () => {
    if (!selectedProduct) return;
    try {
      await catalogueApi.deleteProduct(selectedProduct.id);
      setShowDeleteModal(false);
      setSelectedProduct(null);
      await refetchProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleQuantityChange = (productId: string, quantity: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(0, quantity),
    }));
  };

  const handleAddToCart = (product: Product) => {
    const quantity = quantities[product.id] || 0;
    if (quantity > 0) {
      dispatch(addToCart({ product, quantity }));
      navigate('/cart');
    }
  };

  const handlePageChange = (page: number) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', String(page));
    setSearchParams(newParams);
  };

  const handlePageSizeChangeTable = (pageSize: number) => {
    setPagination((prev) => ({ ...prev, limit: pageSize, page: 1 }));
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const columns: Column<Product>[] = useMemo(() => {
    const priceCol = (
      key: string,
      label: string,
      get: (p: Product) => number | null | undefined
    ): Column<Product> => ({
      key,
      label,
      align: 'right',
      minWidth: 88,
      render: (p) => {
        const v = get(p);
        return v != null ? Number(v).toFixed(2) : '—';
      },
    });

    const base: Column<Product>[] = [
      {
        key: 'image',
        label: 'Image',
        minWidth: 80,
        render: (product) => (
          <FallbackImage
            src={product.imageUrl || DEFAULT_PRODUCT_IMAGE}
            width={40}
            height={40}
            className="object-cover border rounded"
            alt={product.name}
          />
        ),
      },
      { key: 'code', label: 'Code', minWidth: 100, render: (p) => p.code || '—' },
      { key: 'name', label: 'Product Name', minWidth: 160 },
      priceCol('inr', 'INR', (p) => p.inr),
      priceCol('usd', 'USD', (p) => p.usd),
      priceCol('euro', 'EUR', (p) => p.euro),
      priceCol('cad', 'CAD', (p) => p.cad),
      priceCol('aud', 'AUD', (p) => p.aud),
      priceCol('nzd', 'NZD', (p) => p.nzd),
      priceCol('sgd', 'SGD', (p) => p.sgd),
      priceCol('aed', 'AED', (p) => p.aed),
      priceCol('gbp', 'GBP', (p) => p.gbp),
      {
        key: 'quantity',
        label: 'Qty',
        align: 'center',
        minWidth: 100,
        render: (product) => (
          <input
            type="number"
            value={quantities[product.id] ?? 0}
            min={0}
            className="min-w-[3rem] w-28 py-2 px-3 border border-gray-300 rounded text-sm"
            onChange={(e) =>
              handleQuantityChange(product.id, parseInt(e.target.value, 10) || 0)
            }
          />
        ),
      },
      {
        key: 'actions',
        label: 'Cart',
        align: 'center',
        minWidth: 130,
        render: (product) => (
          <Button
            type="button"
            variant="light-primary"
            size="small"
            onClick={() => handleAddToCart(product)}
          >
            <i className="ti ti-shopping-cart" aria-hidden /> Add
          </Button>
        ),
      },
    ];
    if (canManage) {
      base.push({
        key: 'manage',
        label: 'Manage',
        align: 'center',
        minWidth: 100,
        render: (product) => (
          <TableRowActions
            iconSize="sm"
            editPermission={PRODUCT_PERMISSIONS.WRITE}
            deletePermission={PRODUCT_PERMISSIONS.DELETE}
            onEdit={() => {
              setSelectedProduct(product);
              setShowEditModal(true);
            }}
            onDelete={() => {
              setSelectedProduct(product);
              setShowDeleteModal(true);
            }}
          />
        ),
      });
    }
    return base;
  }, [canManage, quantities]);

  if (loading && products.length === 0) {
    return (
      <div className="container pl-backdrop-host" style={{ minHeight: '20rem' }}>
        <BackdropLoader open fullScreen={false} message="Loading products…" minHeight="20rem" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="container px-2 px-md-3">
      <PageHeader
        className="mb-3"
        title="Browse Products"
        subtitle={
          <span className="text-sm md:text-base">
            <a href="/dashboard" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}>Dashboard</a>
            {categoryId ? (
              <>
                <span className="mx-2">&gt;</span>
                <a href="/categories" onClick={(e) => { e.preventDefault(); navigate('/categories'); }}>Categories</a>
                <span className="mx-2">&gt;</span>
                <span>{categoryName ?? '…'}</span>
              </>
            ) : null}
          </span>
        }
        actions={
          <PermissionGuard permission={PRODUCT_PERMISSIONS.WRITE}>
            <Button color="primary" onClick={() => setShowCreateModal(true)}>
              <i className="ti ti-plus mr-2" />
              Create Product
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

      <div className="row">
        <div className="card col-md-12 mx-auto">
          <div className="card-body px-2 py-1">
            <DataTable<Product>
              data={products}
              columns={columns}
              pinActionsLeft
              isLoading={loading}
              emptyMessage="No products found"
              keyExtractor={(p) => p.id}
              minTableWidth={1500}
              pagination={
                pagination.totalPages > 0
                  ? {
                      currentPage: pagination.page,
                      totalPages: pagination.totalPages,
                      totalItems: pagination.total,
                      pageSize: pagination.limit,
                      onPageChange: handlePageChange,
                      onPageSizeChange: handlePageSizeChangeTable,
                      pageSizeOptions: [10, 20, 50, 100],
                    }
                  : undefined
              }
            />
          </div>
        </div>
      </div>

      <CreateProductModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          refetchProducts();
        }}
        initialCategoryId={categoryId || undefined}
      />

      <EditProductModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedProduct(null);
        }}
        onSuccess={() => {
          setShowEditModal(false);
          setSelectedProduct(null);
          refetchProducts();
        }}
        product={selectedProduct}
      />

      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedProduct(null);
        }}
        title="Delete Product"
        footer={
          <ModalFooterButtons
            onCancel={() => {
              setShowDeleteModal(false);
              setSelectedProduct(null);
            }}
            onConfirm={handleDeleteProduct}
            confirmLabel="Delete"
            confirmColor="error"
          />
        }
      >
        <p>
          Are you sure you want to delete <strong>{selectedProduct?.name}</strong>? This action cannot
          be undone.
        </p>
      </Modal>
    </div>
  );
};
