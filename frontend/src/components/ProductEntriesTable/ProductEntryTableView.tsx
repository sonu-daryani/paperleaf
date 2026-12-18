import type { Product } from '../../services/catalogueApi';
import { TableIconButton } from '../molecules/TableRowActions';
import { FormControlInput } from '../atoms/FormControlInput';
import { FallbackImage, DEFAULT_PRODUCT_IMAGE } from '../FallbackImage';
import type { ProductEntryRow, ProductEntriesTableVariant, ResolvedRowContext } from './types';
import { formatInr, getAvailableProductsForRow } from './utils';

interface ProductEntryTableViewProps {
  rows: ResolvedRowContext[];
  variant: ProductEntriesTableVariant;
  productInputType: 'number' | 'select';
  editable: boolean;
  products: Product[];
  items: ProductEntryRow[];
  showAvailableColumn: boolean;
  unitPriceEditable: boolean;
  hasRemoveCol: boolean;
  minRows: number;
  tableSize: 'sm' | 'default';
  getRowKey: (row: ProductEntryRow, index: number) => string | number;
  onRemoveRow?: (index: number) => void;
  onUpdateRow?: (index: number, field: 'productId' | 'quantity' | 'unitPrice', value: number | undefined) => void;
}

export function ProductEntryTableView({
  rows,
  variant,
  productInputType,
  editable,
  products,
  items,
  showAvailableColumn,
  unitPriceEditable,
  hasRemoveCol,
  minRows,
  tableSize,
  getRowKey,
  onRemoveRow,
  onUpdateRow,
}: ProductEntryTableViewProps) {
  const isMinimal = variant === 'minimal';
  const tableClass =
    tableSize === 'sm'
      ? 'table table-sm align-middle pl-product-entries__table mb-0'
      : 'table align-middle pl-product-entries__table mb-0';

  return (
    <div className="pl-product-entries__table-wrap">
      <table className={tableClass}>
        <thead>
          <tr>
            {variant === 'full' && <th scope="col">#</th>}
            {variant === 'full' && <th scope="col">Image</th>}
            {variant === 'full' && (
              <th scope="col" className="pl-product-entries__col-code">
                Code
              </th>
            )}
            {variant === 'full' && (
              <th scope="col" className="pl-product-entries__col-name">
                Name
              </th>
            )}
            {variant === 'full' && productInputType === 'number' && (
              <th scope="col" className="pl-product-entries__col-product-id">
                Product ID
              </th>
            )}
            {variant === 'full' && productInputType === 'select' && (
              <th scope="col">Product</th>
            )}
            {isMinimal && <th scope="col">Product</th>}
            {showAvailableColumn && (
              <th scope="col" className="text-end pl-product-entries__col-avail">
                Avail. qty
              </th>
            )}
            <th scope="col" className="pl-product-entries__col-qty">
              Qty.
            </th>
            <th scope="col" className="text-end">
              Unit price (INR)
            </th>
            <th scope="col" className="text-end">
              Total (INR)
            </th>
            {hasRemoveCol && <th scope="col" className="text-center" style={{ width: 56 }}>
              <span className="visually-hidden">Remove</span>
            </th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((ctx) => {
            const { index: idx, row, product, unitPrice, lineTotal, availQty, qtyError, availableLabel } =
              ctx;
            return (
              <tr key={getRowKey(row, idx)}>
                {variant === 'full' && <td className="text-muted small">{idx + 1}</td>}
                {variant === 'full' && (
                  <td>
                    <FallbackImage
                      src={product?.imageUrl || DEFAULT_PRODUCT_IMAGE}
                      className="img-fluid border rounded"
                      width={48}
                      height={48}
                      alt=""
                    />
                  </td>
                )}
                {variant === 'full' && (
                  <td className="small pl-product-entries__col-code">
                    {product?.code ?? (row.productId ? `#${row.productId}` : '—')}
                  </td>
                )}
                {variant === 'full' && (
                  <td className="small pl-product-entries__col-name">
                    <span className="d-block text-break">{product?.name ?? '—'}</span>
                    {product?.code && (
                      <span className="text-muted d-xl-none">{product.code}</span>
                    )}
                  </td>
                )}
                {variant === 'full' && productInputType === 'number' && editable && (
                  <td className="pl-product-entries__col-product-id">
                    <FormControlInput
                      type="number"
                      min={0}
                      value={row.productId || ''}
                      onChange={(e) => onUpdateRow?.(idx, 'productId', Number(e.target.value) || 0)}
                      aria-label={`Product ID row ${idx + 1}`}
                    />
                  </td>
                )}
                {variant === 'full' && productInputType === 'select' && (
                  <td>
                    {editable ? (
                      <select
                        className="form-select pl-input pl-select"
                        value={row.productId || ''}
                        onChange={(e) => onUpdateRow?.(idx, 'productId', Number(e.target.value) || 0)}
                        aria-label={`Product row ${idx + 1}`}
                      >
                        <option value="">Select product</option>
                        {getAvailableProductsForRow(products, items, idx, row.productId).map((p) => (
                          <option key={p.id} value={p.integerId}>
                            {p.name} {p.code ? `(${p.code})` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="small">{product?.name ?? '—'}</span>
                    )}
                  </td>
                )}
                {isMinimal && (
                  <td>
                    {editable ? (
                      <select
                        className="form-select pl-input pl-select"
                        value={row.productId || ''}
                        onChange={(e) =>
                          onUpdateRow?.(idx, 'productId', e.target.value ? Number(e.target.value) : 0)
                        }
                      >
                        <option value="">Select product</option>
                        {getAvailableProductsForRow(products, items, idx, row.productId).map((p) => (
                          <option key={p.id} value={p.integerId}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="small">{product?.name ?? '—'}</span>
                    )}
                  </td>
                )}
                {showAvailableColumn && (
                  <td className="text-end small">
                    {row.productId > 0 ? (
                      <span className={availQty === 0 ? 'pl-product-entries__avail-zero' : ''}>
                        {availQty ?? '—'}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                )}
                <td className={qtyError ? 'pl-product-entries__cell-error' : undefined}>
                  {editable ? (
                    <>
                      <FormControlInput
                        type="number"
                        min={0}
                        value={row.quantity}
                        className={qtyError ? 'is-invalid' : undefined}
                        onChange={(e) => {
                          const parsed = parseInt(e.target.value, 10);
                          onUpdateRow?.(idx, 'quantity', Number.isNaN(parsed) ? 0 : parsed);
                        }}
                        aria-label={`Quantity row ${idx + 1}`}
                        aria-invalid={qtyError ? true : undefined}
                      />
                      {qtyError && (
                        <span className="pl-product-entries__error-msg" role="alert">
                          {qtyError}
                        </span>
                      )}
                      {!qtyError && availableLabel && (
                        <span className="pl-product-entries__hint">{availableLabel}</span>
                      )}
                    </>
                  ) : (
                    row.quantity
                  )}
                </td>
                <td className="text-end">
                  {editable && unitPriceEditable ? (
                    <FormControlInput
                      type="number"
                      className="text-end"
                      step={0.01}
                      min={0}
                      value={row.unitPrice ?? ''}
                      onChange={(e) =>
                        onUpdateRow?.(
                          idx,
                          'unitPrice',
                          e.target.value === '' ? undefined : Number(e.target.value)
                        )
                      }
                      aria-label={`Unit price row ${idx + 1}`}
                    />
                  ) : (
                    unitPrice.toFixed(2)
                  )}
                </td>
                <td className="text-end fw-semibold">₹{formatInr(lineTotal)}</td>
                {hasRemoveCol && onRemoveRow && (
                  <td className="text-center">
                    <TableIconButton
                      iconClass="ti ti-trash"
                      color="danger"
                      iconSize="sm"
                      disabled={items.length <= minRows}
                      onClick={() => onRemoveRow(idx)}
                      aria-label={`Remove row ${idx + 1}`}
                    />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
