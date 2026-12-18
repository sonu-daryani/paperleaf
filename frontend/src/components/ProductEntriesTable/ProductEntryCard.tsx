import type { Product } from '../../services/catalogueApi';
import { TableIconButton } from '../molecules/TableRowActions';
import { FormControlInput } from '../atoms/FormControlInput';
import { FallbackImage, DEFAULT_PRODUCT_IMAGE } from '../FallbackImage';
import type { ProductEntriesTableVariant } from './types';
import type { ResolvedRowContext } from './types';
import { getAvailableProductsForRow } from './utils';
import { formatInr } from './utils';
import type { ProductEntryRow } from './types';

interface ProductEntryCardProps {
  ctx: ResolvedRowContext;
  variant: ProductEntriesTableVariant;
  productInputType: 'number' | 'select';
  editable: boolean;
  products: Product[];
  items: ProductEntryRow[];
  showAvailableColumn: boolean;
  unitPriceEditable: boolean;
  canRemove: boolean;
  minRows: number;
  totalItemCount: number;
  onRemoveRow?: (index: number) => void;
  onUpdateRow?: (index: number, field: 'productId' | 'quantity' | 'unitPrice', value: number | undefined) => void;
}

export function ProductEntryCard({
  ctx,
  variant,
  productInputType,
  editable,
  products,
  items,
  showAvailableColumn,
  unitPriceEditable,
  canRemove,
  minRows,
  totalItemCount,
  onRemoveRow,
  onUpdateRow,
}: ProductEntryCardProps) {
  const { index: idx, row, product, unitPrice, lineTotal, availQty, qtyError, availableLabel } = ctx;
  const isFull = variant === 'full';
  const hasError = Boolean(qtyError);

  return (
    <article
      className={`pl-product-entries__card${hasError ? ' pl-product-entries__card--invalid' : ''}`}
      aria-label={`Line item ${idx + 1}`}
    >
      <div className="pl-product-entries__card-header">
        {isFull && <span className="pl-product-entries__card-index">{idx + 1}</span>}
        {isFull && (
          <div className="pl-product-entries__card-image">
            <FallbackImage
              src={product?.imageUrl || DEFAULT_PRODUCT_IMAGE}
              width={52}
              height={52}
              alt=""
            />
          </div>
        )}
        <div className="pl-product-entries__card-header-main">
          {isFull ? (
            <>
              <p className="pl-product-entries__card-title">
                {product?.name ?? (row.productId ? `Product #${row.productId}` : 'Select a product')}
              </p>
              <p className="pl-product-entries__card-meta">
                {[product?.code, row.productId ? `ID ${row.productId}` : null].filter(Boolean).join(' · ') || '—'}
              </p>
            </>
          ) : (
            <p className="pl-product-entries__card-title mb-0">
              {product?.name ?? 'Product'}
            </p>
          )}
        </div>
        {canRemove && onRemoveRow && (
          <div className="pl-product-entries__card-remove">
            <TableIconButton
              iconClass="ti ti-trash"
              color="danger"
              iconSize="sm"
              disabled={totalItemCount <= minRows}
              onClick={() => onRemoveRow(idx)}
              aria-label="Remove line"
            />
          </div>
        )}
      </div>

      {editable && (isFull ? productInputType === 'number' : true) && (
        <div className="pl-product-entries__card-field pl-product-entries__card-field--full mb-2">
          <label className="pl-product-entries__card-field-label" htmlFor={`pe-product-${idx}`}>
            {isFull && productInputType === 'number' ? 'Product ID' : 'Product'}
          </label>
          {isFull && productInputType === 'number' ? (
            <FormControlInput
              id={`pe-product-${idx}`}
              type="number"
              min={0}
              value={row.productId || ''}
              onChange={(e) => onUpdateRow?.(idx, 'productId', Number(e.target.value) || 0)}
            />
          ) : (
            <select
              id={`pe-product-${idx}`}
              className="form-select pl-input pl-select pl-product-entries__card-product-select"
              value={row.productId || ''}
              onChange={(e) =>
                onUpdateRow?.(idx, 'productId', e.target.value ? Number(e.target.value) : 0)
              }
            >
              <option value="">Select product</option>
              {getAvailableProductsForRow(products, items, idx, row.productId).map((p: Product) => (
                <option key={p.id} value={p.integerId}>
                  {p.name}
                  {p.code ? ` (${p.code})` : ''}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      <div className="pl-product-entries__card-grid">
        {showAvailableColumn && (
          <div className="pl-product-entries__card-field">
            <span className="pl-product-entries__card-field-label">Available qty</span>
            <span
              className={`pl-product-entries__card-field-value${
                availQty === 0 ? ' pl-product-entries__avail-zero' : ''
              }`}
            >
              {row.productId > 0 ? (availQty ?? '—') : '—'}
            </span>
          </div>
        )}
        <div className="pl-product-entries__card-field">
          <label className="pl-product-entries__card-field-label" htmlFor={`pe-qty-${idx}`}>
            Quantity
          </label>
          {editable ? (
            <FormControlInput
              id={`pe-qty-${idx}`}
              type="number"
              min={0}
              value={row.quantity}
              className={qtyError ? 'is-invalid' : undefined}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10);
                onUpdateRow?.(idx, 'quantity', Number.isNaN(parsed) ? 0 : parsed);
              }}
            />
          ) : (
            <span className="pl-product-entries__card-field-value">{row.quantity}</span>
          )}
        </div>
        <div className="pl-product-entries__card-field">
          <label className="pl-product-entries__card-field-label" htmlFor={`pe-price-${idx}`}>
            Unit price (INR)
          </label>
          {editable && unitPriceEditable ? (
            <FormControlInput
              id={`pe-price-${idx}`}
              type="number"
              className="text-end"
              step={0.01}
              min={0}
              value={row.unitPrice ?? ''}
              onChange={(e) =>
                onUpdateRow?.(idx, 'unitPrice', e.target.value === '' ? undefined : Number(e.target.value))
              }
            />
          ) : (
            <span className="pl-product-entries__card-field-value">{unitPrice.toFixed(2)}</span>
          )}
        </div>
        <div className="pl-product-entries__card-field">
          <span className="pl-product-entries__card-field-label">Line total (INR)</span>
          <span className="pl-product-entries__card-field-value pl-product-entries__card-field-value--total">
            ₹{formatInr(lineTotal)}
          </span>
        </div>
      </div>

      {qtyError && (
        <p className="pl-product-entries__card-alert mb-0" role="alert">
          {qtyError}
        </p>
      )}
      {!qtyError && availableLabel && (
        <p className="pl-product-entries__hint mb-0 mt-2">{availableLabel}</p>
      )}
    </article>
  );
}
