import type { ApiError } from './requestHandler';

export interface InsufficientStockItem {
  product_id: number;
  product_name: string;
  requested: number;
  available: number;
}

export interface InsufficientStockError {
  code: 'insufficient_stock';
  message: string;
  insufficient_items: InsufficientStockItem[];
}

function normalizeInsufficientItems(raw: unknown): InsufficientStockItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const row = item as Record<string, unknown>;
      const productId = Number(row.product_id ?? row.productId);
      if (!productId) return null;
      return {
        product_id: productId,
        product_name: String(row.product_name ?? row.productName ?? `Product #${productId}`),
        requested: Number(row.requested ?? 0),
        available: Number(row.available ?? 0),
      };
    })
    .filter((x): x is InsufficientStockItem => x != null);
}

function parseDetailObject(detail: unknown): InsufficientStockError | null {
  if (!detail || typeof detail !== 'object') return null;
  const d = detail as Record<string, unknown>;
  if (d.code !== 'insufficient_stock') return null;
  return {
    code: 'insufficient_stock',
    message:
      typeof d.message === 'string'
        ? d.message
        : 'Insufficient stock to acknowledge. Edit the requisition to reduce quantities to available stock, then acknowledge.',
    insufficient_items: normalizeInsufficientItems(d.insufficient_items ?? d.insufficientItems),
  };
}

/** Extract structured insufficient_stock payload from API error responses. */
export function parseInsufficientStockFromApiError(err: unknown): InsufficientStockError | null {
  if (!err || typeof err !== 'object') return null;
  const apiErr = err as ApiError;
  const data = apiErr.responseData as Record<string, unknown> | undefined;
  if (!data) return null;

  const fromDetails = parseDetailObject(data.error && typeof data.error === 'object'
    ? (data.error as Record<string, unknown>).details
    : undefined);
  if (fromDetails) return fromDetails;

  const fromDetail = parseDetailObject(data.detail);
  if (fromDetail) return fromDetail;

  const errMsg = apiErr.message ?? apiErr.detail;
  if (typeof errMsg === 'string' && errMsg.includes('insufficient_stock')) {
    try {
      const jsonStart = errMsg.indexOf('{');
      if (jsonStart >= 0) {
        const parsed = JSON.parse(errMsg.slice(jsonStart).replace(/'/g, '"')) as Record<string, unknown>;
        const fromMsg = parseDetailObject(parsed);
        if (fromMsg) return fromMsg;
      }
    } catch {
      /* ignore malformed embedded JSON */
    }
  }

  return null;
}

export function insufficientStockSummaryMessage(err: InsufficientStockError): string {
  return err.message;
}
