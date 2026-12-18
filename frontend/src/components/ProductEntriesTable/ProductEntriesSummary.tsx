import { FormControlInput } from '../atoms/FormControlInput';
import { formatInr } from './utils';

interface ProductEntriesSummaryProps {
  subtotal: number;
  adjustment: number;
  grandTotal: number;
  editable: boolean;
  onAdjustmentChange?: (value: number) => void;
}

export function ProductEntriesSummary({
  subtotal,
  adjustment,
  grandTotal,
  editable,
  onAdjustmentChange,
}: ProductEntriesSummaryProps) {
  return (
    <div className="pl-product-entries__summary" role="region" aria-label="Line items totals">
      <div className="pl-product-entries__summary-row">
        <span>Subtotal</span>
        <strong>₹{formatInr(subtotal)}</strong>
      </div>
      <div className="pl-product-entries__summary-row">
        <span>Adjustment (INR)</span>
        {editable && onAdjustmentChange != null ? (
          <FormControlInput
            type="number"
            className="pl-product-entries__summary-input text-end"
            step={0.01}
            value={adjustment}
            onChange={(e) => onAdjustmentChange(Number(e.target.value) || 0)}
            aria-label="Adjustment in INR"
          />
        ) : (
          <strong>₹{formatInr(adjustment)}</strong>
        )}
      </div>
      <div className="pl-product-entries__summary-row pl-product-entries__summary-row--grand">
        <span>Grand total (INR)</span>
        <strong>₹{formatInr(grandTotal)}</strong>
      </div>
    </div>
  );
}
