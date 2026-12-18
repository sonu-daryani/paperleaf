/**
 * Reusable requisition details: meta card (From, To, Status, Invoice, dates) and items table.
 * Used on DetailsPage and inside AcknowledgeReceiveModal.
 */
import type { RequisitionResponse, RequisitionItemResponse } from '../services/requisitionsApi';
import type { Product } from '../services/catalogueApi';
import { getRequisitionStatusLabel } from '../utils/requisitionStatus';
import { TableScrollWrapper } from './molecules/DataTable';
import { ProductEntriesTable, type ProductEntryRow } from './ProductEntriesTable';

function formatDate(s: string | undefined): string {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleString();
  } catch {
    return s;
  }
}

interface EntityInfo {
  name: string;
  type: string;
  address?: string;
  deliveryAddress?: string;
}

function fromInfo(req: RequisitionResponse): EntityInfo {
  if (req.fromEntityType === 'branch' && req.fromBranchId != null) {
    return {
      name: req.fromBranchName ?? `Branch #${req.fromBranchId}`,
      type: 'Branch',
      address: req.fromBranchAddress,
      deliveryAddress: req.fromBranchDeliveryAddress,
    };
  }
  if (req.fromEntityType === 'subcentre' && req.fromSubcentreId != null) {
    return {
      name: req.fromSubcentreName ?? `Subcentre #${req.fromSubcentreId}`,
      type: 'Subcentre',
      address: req.fromSubcentreAddress,
    };
  }
  if (req.fromEntityType === 'vendor' && req.fromVendorId != null) {
    return { name: req.fromVendorName ?? `Vendor #${req.fromVendorId}`, type: 'Vendor' };
  }
  return { name: req.fromEntityType || '—', type: '' };
}

function toInfo(req: RequisitionResponse): EntityInfo {
  if (req.toEntityType === 'hq') return { name: 'HQ', type: 'Headquarters' };
  if (req.toEntityType === 'subcentre' && req.toSubcentreId != null) {
    return {
      name: req.toSubcentreName ?? `Subcentre #${req.toSubcentreId}`,
      type: 'Subcentre',
      address: req.toSubcentreAddress,
      deliveryAddress: req.toSubcentreDeliveryAddress,
    };
  }
  return { name: req.toEntityType || '—', type: '' };
}

function EntityCard({ label, info }: { label: string; info: EntityInfo }) {
  return (
    <div>
      <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em', fontSize: '0.7rem' }}>
        {label}
      </p>
      <p className="fw-semibold mb-0" style={{ fontSize: '0.9rem' }}>{info.name}</p>
      {info.type && <p className="text-muted mb-0" style={{ fontSize: '0.78rem' }}>{info.type}</p>}
      {info.address && (
        <p className="text-muted mb-0" style={{ fontSize: '0.78rem' }}>
          {info.address}
        </p>
      )}
      {info.deliveryAddress && info.deliveryAddress !== info.address && (
        <p className="text-muted mb-0" style={{ fontSize: '0.78rem' }}>
          <span className="text-muted" style={{ fontSize: '0.7rem' }}>Delivery: </span>
          {info.deliveryAddress}
        </p>
      )}
    </div>
  );
}

export interface RequisitionDetailsContentProps {
  req: RequisitionResponse;
  productMap: Record<number, Product>;
  /** If provided, used instead of default status text (e.g. status dropdown on details page) */
  statusElement?: React.ReactNode;
  /** Optional actions to show below meta row (e.g. Edit, Acknowledge receive) */
  actions?: React.ReactNode;
}

export function RequisitionDetailsContent({ req, productMap, statusElement, actions }: RequisitionDetailsContentProps) {
  const items: ProductEntryRow[] = (req.items ?? []).map((it: RequisitionItemResponse) => ({
    productId: it.productId,
    quantity: it.quantity,
    unitPrice: it.unitPrice,
  }));

  const from = fromInfo(req);
  const to = toInfo(req);

  return (
    <>
      <div className="card mb-3">
        <div className="card-body">
          {/* From / To with full address */}
          <div className="row g-3 mb-3 pb-3" style={{ borderBottom: '1px solid #e9ecef' }}>
            <div className="col-12 col-sm-6 col-md-4">
              <EntityCard label="From" info={from} />
            </div>
            <div className="col-12 col-sm-6 col-md-4">
              <EntityCard label="To" info={to} />
            </div>
          </div>
          <div className="row g-2 small">
            <div className="col-6 col-md-3">
              <strong>Status:</strong>{' '}
              {statusElement ?? getRequisitionStatusLabel(req.status)}
            </div>
            <div className="col-6 col-md-3">
              <strong>Invoice #:</strong> {req.invoiceNum || '—'}
            </div>
            <div className="col-6 col-md-3">
              <strong>Created:</strong> {formatDate(req.createdAt)}
            </div>
            {req.acknowledgedAt && (
              <div className="col-6 col-md-3">
                <strong>Acknowledged (req to):</strong> {formatDate(req.acknowledgedAt)}
              </div>
            )}
            {req.dispatchedAt && (
              <div className="col-6 col-md-3">
                <strong>Dispatched:</strong> {formatDate(req.dispatchedAt)}
              </div>
            )}
            {req.inTransitAt && (
              <div className="col-6 col-md-3">
                <strong>In transit:</strong> {formatDate(req.inTransitAt)}
              </div>
            )}
            {req.deliveredAt && (
              <div className="col-6 col-md-3">
                <strong>Delivered:</strong> {formatDate(req.deliveredAt)}
              </div>
            )}
            {req.receivedAckAt && (
              <div className="col-6 col-md-3">
                <strong>Received ack:</strong> {formatDate(req.receivedAckAt)}
              </div>
            )}
          </div>
          {actions && <div className="mt-2 d-flex gap-2 flex-wrap">{actions}</div>}
        </div>
      </div>

      <div className="card">
        <div className="card-body px-2 py-3">
          <TableScrollWrapper>
            <ProductEntriesTable
              items={items}
              products={Object.values(productMap)}
              productMap={productMap}
              editable={false}
              variant="full"
              productInputType="select"
              showFooter={true}
              adjustment={req.adjustment ?? 0}
              tableSize="default"
              className="min-w-[600px] w-full"
            />
          </TableScrollWrapper>
        </div>
      </div>
    </>
  );
}
