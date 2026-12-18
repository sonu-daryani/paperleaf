/**
 * Reusable product line-items editor: responsive table (tablet+) and card layout (mobile).
 */
import { useMemo } from 'react';
import { cn } from '../../utils/cn';
import { Button } from '../atoms/Button';
import { ProductEntryCard } from './ProductEntryCard';
import { ProductEntryTableView } from './ProductEntryTableView';
import { ProductEntriesSummary } from './ProductEntriesSummary';
import type { ProductEntriesTableProps, ResolvedRowContext } from './types';
import { getProduct } from './utils';
import './productEntriesTable.css';

export type { ProductEntryRow, ProductEntriesTableProps, ProductEntriesTableVariant } from './types';

export function ProductEntriesTable({
  items,
  products,
  productMap,
  editable = true,
  variant = 'full',
  productInputType = 'select',
  showFooter = false,
  adjustment = 0,
  onAdjustmentChange,
  onAddRow,
  onRemoveRow,
  onUpdateRow,
  getQuantityMax,
  showAvailableColumn = false,
  getAvailableQty,
  getQuantityError,
  addRowLabel = 'Add row',
  minRows = 1,
  unitPriceEditable = true,
  getRowKey = (row, i) => row.id ?? i,
  className = '',
  tableSize = 'sm',
  label,
  emptyMessage = 'No line items.',
}: ProductEntriesTableProps) {
  const resolvedProductMap = useMemo(
    () =>
      productMap ??
      products.reduce<Record<number, import('../../services/catalogueApi').Product>>((acc, p) => {
        const k = Number(p.integerId);
        if (!Number.isNaN(k)) acc[k] = p;
        return acc;
      }, {}),
    [productMap, products]
  );

  const hasAvailCol = showAvailableColumn && getAvailableQty != null;
  const hasRemoveCol = editable && onRemoveRow != null;

  const rows: ResolvedRowContext[] = useMemo(
    () =>
      items.map((row, idx) => {
        const product = getProduct(row.productId, resolvedProductMap, products);
        const unitPrice = row.unitPrice ?? product?.inr ?? product?.price ?? 0;
        const lineTotal = (row.quantity || 0) * unitPrice;
        const qtyMax = getQuantityMax?.(idx, row.productId);
        const availQty = row.productId > 0 ? getAvailableQty?.(row.productId) : undefined;
        const qtyError = getQuantityError?.(idx, row.productId, row.quantity ?? 0) ?? null;
        const availableLabel =
          !hasAvailCol && qtyMax != null && row.productId > 0 ? `Max for this line: ${qtyMax}` : null;
        return {
          index: idx,
          row,
          product,
          unitPrice,
          lineTotal,
          qtyMax,
          availQty,
          qtyError,
          availableLabel,
        };
      }),
    [items, resolvedProductMap, products, getQuantityMax, getAvailableQty, getQuantityError, hasAvailCol]
  );

  const subtotal = rows.reduce((s, r) => s + r.lineTotal, 0);
  const grandTotal = subtotal + (showFooter ? adjustment : 0);

  const sharedRowProps = {
    variant,
    productInputType,
    editable,
    products,
    items,
    showAvailableColumn: hasAvailCol,
    unitPriceEditable,
    canRemove: hasRemoveCol,
    minRows,
    totalItemCount: items.length,
    onRemoveRow,
    onUpdateRow,
  };

  return (
    <section className={cn('pl-product-entries', className)} aria-label={label ?? 'Product line items'}>
      {label && <div className="pl-product-entries__label">{label}</div>}

      {items.length === 0 ? (
        <p className="pl-product-entries__empty mb-0">{emptyMessage}</p>
      ) : (
        <>
          <ProductEntryTableView
            rows={rows}
            hasRemoveCol={hasRemoveCol}
            tableSize={tableSize}
            getRowKey={getRowKey}
            {...sharedRowProps}
          />

          <div className="pl-product-entries__cards" role="list">
            {rows.map((ctx) => (
              <ProductEntryCard key={getRowKey(ctx.row, ctx.index)} ctx={ctx} {...sharedRowProps} />
            ))}
          </div>
        </>
      )}

      {showFooter && items.length > 0 && (
        <ProductEntriesSummary
          subtotal={subtotal}
          adjustment={adjustment}
          grandTotal={grandTotal}
          editable={editable}
          onAdjustmentChange={onAdjustmentChange}
        />
      )}

      {editable && onAddRow != null && (
        <div className="pl-product-entries__actions">
          <Button variant="outline-secondary" size="small" onClick={onAddRow}>
            <i className="ti ti-plus me-1" aria-hidden />
            {addRowLabel}
          </Button>
        </div>
      )}
    </section>
  );
}
