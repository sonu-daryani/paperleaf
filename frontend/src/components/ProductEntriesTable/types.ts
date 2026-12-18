import type { Product } from '../../services/catalogueApi';

export interface ProductEntryRow {
  productId: number;
  quantity: number;
  unitPrice?: number;
  id?: string | number;
}

export type ProductEntriesTableVariant = 'full' | 'minimal';

export interface ProductEntriesTableProps {
  items: ProductEntryRow[];
  products: Product[];
  productMap?: Record<number, Product>;
  editable?: boolean;
  variant?: ProductEntriesTableVariant;
  productInputType?: 'number' | 'select';
  showFooter?: boolean;
  adjustment?: number;
  onAdjustmentChange?: (value: number) => void;
  onAddRow?: () => void;
  onRemoveRow?: (index: number) => void;
  onUpdateRow?: (index: number, field: 'productId' | 'quantity' | 'unitPrice', value: number | undefined) => void;
  getQuantityMax?: (index: number, productId: number) => number | undefined;
  showAvailableColumn?: boolean;
  getAvailableQty?: (productId: number) => number | undefined;
  getQuantityError?: (index: number, productId: number, quantity: number) => string | null;
  addRowLabel?: string;
  minRows?: number;
  unitPriceEditable?: boolean;
  getRowKey?: (row: ProductEntryRow, index: number) => string | number;
  className?: string;
  tableSize?: 'sm' | 'default';
  /** Section label (e.g. "Items"). */
  label?: string;
  emptyMessage?: string;
}

export interface ResolvedRowContext {
  index: number;
  row: ProductEntryRow;
  product?: Product;
  unitPrice: number;
  lineTotal: number;
  qtyMax?: number;
  availQty?: number;
  qtyError: string | null;
  availableLabel: string | null;
}
