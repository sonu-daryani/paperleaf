/** Shared formatters for stock / payment summary total cards. */

import type { StockSummaryItemResponse } from '../services/stockReturnApi';

export function formatSummaryAmount(n: number): string {
  return Number.isFinite(n)
    ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '0.00';
}

export function formatSummaryQty(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString('en-IN') : '0';
}

export function qtyAmountSubtitle(qty: number, amount: number): string {
  return `${formatSummaryQty(qty)} qty · ₹${formatSummaryAmount(amount)}`;
}

export function inrSubtitle(amount: number): string {
  return `₹${formatSummaryAmount(amount)}`;
}

export interface StockSummaryTotals {
  stockInQty: number;
  stockInAmount: number;
  saleQty: number;
  saleAmount: number;
  stockReturnQty: number;
  stockReturnAmount: number;
  availableQty: number;
  availableAmount: number;
}

/** Sum line items; available follows Stock In − Stock Out + Stock Return per row. */
export function aggregateStockSummaryTotals(rows: StockSummaryItemResponse[]): StockSummaryTotals {
  return rows.reduce(
    (acc, r) => {
      acc.stockInQty += r.stockInQty;
      acc.stockInAmount += r.stockInAmount;
      acc.saleQty += r.saleQty;
      acc.saleAmount += r.saleAmount;
      acc.stockReturnQty += r.stockReturnQty;
      acc.stockReturnAmount += r.stockReturnAmount;
      acc.availableQty += r.availableQty;
      acc.availableAmount += r.availableAmount;
      return acc;
    },
    {
      stockInQty: 0,
      stockInAmount: 0,
      saleQty: 0,
      saleAmount: 0,
      stockReturnQty: 0,
      stockReturnAmount: 0,
      availableQty: 0,
      availableAmount: 0,
    }
  );
}
