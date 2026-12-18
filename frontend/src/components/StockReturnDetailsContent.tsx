/**
 * Reusable stock return details UI: same layout as requisition/invoice details —
 * meta card (From, To, Status, Reference, dates) and items table with image, code, name, qty, unit price, total.
 * Use in preview modal, details page, or anywhere a single stock return is displayed.
 */
import type { StockReturnResponse } from '../services/stockReturnApi';
import { STOCK_RETURN_STATUS } from '../services/stockReturnApi';
import type { Product } from '../services/catalogueApi';
import { ProductEntriesTable, type ProductEntryRow } from './ProductEntriesTable';
import { TableScrollWrapper } from './molecules/DataTable';

function formatDate(s: string | undefined): string {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleString();
  } catch {
    return s;
  }
}

function fromLabel(r: StockReturnResponse): string {
  if (r.fromEntityType === 'branch' && r.fromBranchId != null) {
    return r.fromBranchName ? `${r.fromBranchName} (Branch)` : `Branch #${r.fromBranchId}`;
  }
  if (r.fromEntityType === 'subcentre' && r.fromSubcentreId != null) {
    return r.fromSubcentreName ? `${r.fromSubcentreName} (Subcentre)` : `Subcentre #${r.fromSubcentreId}`;
  }
  return r.fromEntityType || '—';
}

function toLabel(r: StockReturnResponse): string {
  if (r.toEntityType === 'hq') return 'HQ';
  if (r.toEntityType === 'subcentre' && r.toSubcentreId != null) {
    return r.toSubcentreName ? `${r.toSubcentreName} (Subcentre)` : `Subcentre #${r.toSubcentreId}`;
  }
  return r.toEntityType || '—';
}

export interface StockReturnDetailsContentProps {
  stockReturn: StockReturnResponse;
  /** When provided, items table shows Image, Code, Name, Unit price, Total (like invoice details). */
  productMap?: Record<number, Product>;
  /** Optional class for the root element */
  className?: string;
  /** When true, use smaller typography (e.g. inside modals) */
  compact?: boolean;
  /** Optional actions to show below meta row (e.g. Back to list, Download) */
  actions?: React.ReactNode;
  /** When true, wrap items table in scroll wrapper with max height (use on full page) */
  scrollableTable?: boolean;
}

export function StockReturnDetailsContent({
  stockReturn,
  productMap,
  className = '',
  compact = false,
  actions,
  scrollableTable = false,
}: StockReturnDetailsContentProps) {
  const rootClass = compact ? `small ${className}`.trim() : className;
  const items: ProductEntryRow[] = (stockReturn.items ?? []).map((it) => ({
    productId: it.productId,
    quantity: it.quantity,
    unitPrice: undefined,
    id: it.id,
  }));
  const products = productMap ? Object.values(productMap) : [];

  return (
    <div className={rootClass}>
      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 small">
            <div className="col-6 col-md-3">
              <strong>From:</strong> {fromLabel(stockReturn)}
            </div>
            <div className="col-6 col-md-3">
              <strong>To:</strong> {toLabel(stockReturn)}
            </div>
            <div className="col-6 col-md-3">
              <strong>Status:</strong>{' '}
              <span
                className={`badge ${
                  stockReturn.status === STOCK_RETURN_STATUS.ACKNOWLEDGED ? 'bg-success' : 'bg-warning text-dark'
                }`}
              >
                {stockReturn.status === STOCK_RETURN_STATUS.ACKNOWLEDGED ? 'Acknowledged' : 'Pending'}
              </span>
            </div>
            <div className="col-6 col-md-3">
              <strong>Reference #:</strong> {stockReturn.reference ?? `#${stockReturn.id}`}
            </div>
            <div className="col-6 col-md-3">
              <strong>Created:</strong> {formatDate(stockReturn.createdAt)}
            </div>
            {stockReturn.amount != null && (
              <div className="col-6 col-md-3">
                <strong>Amount (INR):</strong>{' '}
                {Number(stockReturn.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            )}
            {stockReturn.acknowledgedAt && (
              <div className="col-6 col-md-3">
                <strong>Acknowledged:</strong> {formatDate(stockReturn.acknowledgedAt)}
              </div>
            )}
          </div>
          {stockReturn.remarks && (
            <p className="mb-0 mt-2"><strong>Remarks:</strong> {stockReturn.remarks}</p>
          )}
          {actions && <div className="mt-2 d-flex gap-2 flex-wrap">{actions}</div>}
        </div>
      </div>

      <div className="card">
        <div className="card-body px-2 py-3">
          {productMap && items.length > 0 ? (
            scrollableTable ? (
              <TableScrollWrapper modal={compact}>
                <ProductEntriesTable
                  items={items}
                  products={products}
                  productMap={productMap}
                  editable={false}
                  variant="full"
                  productInputType="select"
                  showFooter={true}
                  adjustment={0}
                  tableSize="default"
                  className="min-w-[600px] w-full"
                />
              </TableScrollWrapper>
            ) : (
              <ProductEntriesTable
                items={items}
                products={products}
                productMap={productMap}
                editable={false}
                variant="full"
                productInputType="select"
                showFooter={true}
                adjustment={0}
                tableSize="sm"
              />
            )
          ) : (
            <>
              {items.length > 0 && (
                <div className="table-responsive">
                  <table className="table table-bordered table-sm mb-0">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Product ID</th>
                        <th className="text-end">Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr key={item.id ?? idx}>
                          <td>{idx + 1}</td>
                          <td>Product #{item.productId}</td>
                          <td className="text-end">{item.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {stockReturn.amount != null && items.length > 0 && (
                <p className="mb-0 mt-2 text-end">
                  <strong>Grand total (INR):</strong> {Number(stockReturn.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
