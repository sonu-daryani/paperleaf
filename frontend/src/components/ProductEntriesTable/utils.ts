import type { Product } from '../../services/catalogueApi';
import type { ProductEntryRow } from './types';

export function getProduct(
  productId: number,
  productMap: Record<number, Product> | undefined,
  products: Product[]
): Product | undefined {
  const pid = Number(productId);
  if (productMap && productMap[pid]) return productMap[pid];
  return products.find((p) => Number(p.integerId) === pid);
}

export function getAvailableProductsForRow(
  products: Product[],
  items: ProductEntryRow[],
  currentRowIndex: number,
  currentProductId: number
): Product[] {
  const usedElsewhere = new Set<number>(
    items
      .filter((_, i) => i !== currentRowIndex)
      .map((r) => Number(r.productId))
      .filter((id) => id > 0 && !Number.isNaN(id))
  );
  const curPid = Number(currentProductId);
  return products.filter(
    (p) => !usedElsewhere.has(Number(p.integerId)) || Number(p.integerId) === curPid
  );
}

export function formatInr(amount: number): string {
  return amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
