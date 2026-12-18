import { capPageSize } from '../constants/api';
import { requestHandler } from '../utils/requestHandler';

/** API may return image_url (snake_case) or imageUrl. Normalize to imageUrl. */
function normalizeImageUrl(raw: { image?: string | null; image_url?: string | null; imageUrl?: string | null }): string | null {
  const url = raw.imageUrl ?? raw.image_url ?? raw.image ?? null;
  if (!url || !String(url).trim()) return null;
  const s = String(url).trim();
  return s.startsWith('http') ? s : null;
}

type RawCategory = Omit<Category, 'imageUrl'> & { image_url?: string | null; imageUrl?: string | null };
type RawProduct = Omit<Product, 'imageUrl' | 'category' | 'integerId'> & {
  image_url?: string | null;
  imageUrl?: string | null;
  category?: RawCategory;
  integerId?: number;
};

function mapCategory(raw: RawCategory): Category {
  return {
    ...raw,
    imageUrl: normalizeImageUrl({
      image: raw.image,
      image_url: raw.image_url,
      imageUrl: raw.imageUrl,
    }),
  };
}

function mapProduct(raw: RawProduct): Product {
  const integerId =
    typeof raw.integerId === 'number' && !Number.isNaN(raw.integerId) ? raw.integerId : 0;
  return {
    ...raw,
    integerId,
    imageUrl: normalizeImageUrl({
      image: raw.image,
      image_url: raw.image_url,
      imageUrl: raw.imageUrl,
    }),
    category: raw.category ? mapCategory(raw.category) : undefined,
  };
}

export interface Category {
  id: string;
  code: string | null;
  name: string;
  /** @deprecated Use imageUrl for display. Backend may still send image (path). */
  image?: string | null;
  /** Full image URL (https/http) from backend. Use this for display. */
  imageUrl: string | null;
  status: string;
  created_at: string;
  updated_at?: string;
}

export interface Product {
  id: string;
  /** Database PK; use for requisition/stock line items (productId). */
  integerId: number;
  category_id: string;
  code: string | null;
  name: string;
  price: number | null;
  inr: number | null;
  usd: number | null;
  euro: number | null;
  cad: number | null;
  aud: number | null;
  nzd: number | null;
  sgd: number | null;
  aed: number | null;
  gbp: number | null;
  /** @deprecated Use imageUrl for display. Backend may still send image (path). */
  image?: string | null;
  /** Full image URL (https/http) from backend. Use this for display. */
  imageUrl: string | null;
  status: string;
  created_at: string;
  updated_at?: string;
  category?: Category;
}

export interface CategoryCreate {
  code: string;
  name: string;
  image?: string;
  status?: string;
}

export interface CategoryUpdate {
  code?: string;
  name?: string;
  image?: string;
  status?: string;
}

export interface ProductCreate {
  category_id: string;
  code: string;
  name: string;
  price?: number;
  inr?: number;
  usd?: number;
  euro?: number;
  cad?: number;
  aud?: number;
  nzd?: number;
  sgd?: number;
  aed?: number;
  gbp?: number;
  image?: string;
  status?: string;
}

export interface ProductUpdate {
  category_id?: string;
  code?: string;
  name?: string;
  price?: number;
  inr?: number;
  usd?: number;
  euro?: number;
  cad?: number;
  aud?: number;
  nzd?: number;
  sgd?: number;
  aed?: number;
  gbp?: number;
  image?: string;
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

export interface PaginatedProductResponse extends PaginatedResponse<Product> {}

export const catalogueApi = {
  /**
   * Get all categories with pagination support
   * Uses requestHandler - no try/catch needed
   */
  async getCategories(
    page: number = 1,
    limit: number = 20,
    includeProducts = false,
    search?: string
  ): Promise<Category[] | PaginatedResponse<Category>> {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', capPageSize(limit).toString());
    params.append('include_products', includeProducts.toString());
    if (search) {
      params.append('search', search);
    }
    const res = await requestHandler.get<RawCategory[] | PaginatedResponse<RawCategory>>(`/api/v1/catalogue/categories?${params.toString()}`);
    if (Array.isArray(res)) {
      return res.map(mapCategory);
    }
    return { ...res, items: res.items.map(mapCategory) };
  },

  /**
   * Get category by ID
   * Uses requestHandler - no try/catch needed
   */
  async getCategory(id: string): Promise<Category> {
    const res = await requestHandler.get<RawCategory>(`/api/v1/catalogue/categories/${encodeURIComponent(id)}`);
    return mapCategory(res);
  },

  /**
   * Get all products with pagination
   * Uses requestHandler - no try/catch needed
   */
  async getProducts(
    categoryId?: string,
    includeCategory = false,
    page = 1,
    limit = 20,
    search?: string
  ): Promise<PaginatedProductResponse> {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('limit', capPageSize(limit).toString());
    if (categoryId) {
      params.append('category_id', categoryId);
    }
    params.append('include_category', includeCategory.toString());
    if (search) {
      params.append('search', search);
    }
    const res = await requestHandler.get<PaginatedResponse<RawProduct>>(`/api/v1/catalogue/products?${params.toString()}`);
    return { ...res, items: res.items.map(mapProduct) } as PaginatedProductResponse;
  },

  /**
   * Get product by ID
   */
  async getProduct(id: string | number): Promise<Product> {
    const res = await requestHandler.get<RawProduct>(`/api/v1/catalogue/products/${encodeURIComponent(String(id))}`);
    return mapProduct(res);
  },

  /**
   * Create category
   */
  async createCategory(data: CategoryCreate): Promise<Category> {
    const res = await requestHandler.post<RawCategory>('/api/v1/catalogue/categories', {
      code: data.code,
      name: data.name,
      status: data.status ?? 'active',
      image: data.image ?? null,
    });
    return mapCategory(res);
  },

  /**
   * Update category
   */
  async updateCategory(id: string, data: CategoryUpdate): Promise<Category> {
    const res = await requestHandler.put<RawCategory>(`/api/v1/catalogue/categories/${encodeURIComponent(id)}`, data);
    return mapCategory(res);
  },

  /**
   * Delete category
   */
  async deleteCategory(id: string): Promise<void> {
    return requestHandler.delete<void>(`/api/v1/catalogue/categories/${encodeURIComponent(id)}`);
  },

  /**
   * Create product
   */
  async createProduct(data: ProductCreate): Promise<Product> {
    const res = await requestHandler.post<RawProduct>('/api/v1/catalogue/products', {
      ...data,
      status: data.status ?? 'active',
    });
    return mapProduct(res);
  },

  /**
   * Update product
   */
  async updateProduct(id: string, data: ProductUpdate): Promise<Product> {
    const res = await requestHandler.put<RawProduct>(`/api/v1/catalogue/products/${encodeURIComponent(id)}`, data);
    return mapProduct(res);
  },

  /**
   * Delete product
   */
  async deleteProduct(id: string): Promise<void> {
    return requestHandler.delete<void>(`/api/v1/catalogue/products/${encodeURIComponent(id)}`);
  },

  /**
   * Upload image file for category or product. Returns { path: string }.
   */
  async uploadImage(file: File): Promise<{ path: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return requestHandler.postFormData<{ path: string }>('/api/v1/upload', formData);
  },
};
