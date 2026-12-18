import type { ReactNode } from 'react';
import type { Column } from '../components/molecules/DataTable';

/** Truncated table cell with full value on hover. */
export function cellText(value: string | null | undefined, maxWidth = 160): ReactNode {
  const raw = value?.trim() ?? '';
  const display = raw || '—';
  return (
    <span
      className="block truncate text-[14px] text-gray-900"
      style={{ maxWidth }}
      title={raw ? raw : undefined}
    >
      {display}
    </span>
  );
}

export function formatYesNo(value: string | null | undefined): string {
  if (!value) return '—';
  const v = value.trim().toLowerCase();
  if (v === 'yes') return 'Yes';
  if (v === 'no') return 'No';
  return value;
}

/** Move action/manage columns to the front (after #). */
export function withActionsFirst<T>(columns: Column<T>[]): Column<T>[] {
  const leadingKeys = ['actions', 'manage'];
  const leading: Column<T>[] = [];
  const rest: Column<T>[] = [];
  for (const key of leadingKeys) {
    const col = columns.find((c) => c.key === key);
    if (col) leading.push(col);
  }
  for (const col of columns) {
    if (!leadingKeys.includes(col.key)) rest.push(col);
  }
  return [...leading, ...rest];
}

export function parseColumnWidth(minWidth?: number | string, fallback = 120): number {
  if (minWidth == null) return fallback;
  if (typeof minWidth === 'number') return minWidth;
  const n = parseInt(String(minWidth).replace(/px$/i, ''), 10);
  return Number.isFinite(n) ? n : fallback;
}
