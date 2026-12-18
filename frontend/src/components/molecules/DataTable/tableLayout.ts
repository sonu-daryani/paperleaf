/** Viewport-relative max height for list tables in the app shell */
export const PL_TABLE_SCROLL_HEIGHT = 'var(--pl-table-scroll-height)';

/** Shorter scroll area for tables inside modals or compact forms */
export const PL_TABLE_SCROLL_HEIGHT_MODAL = 'var(--pl-table-scroll-height-modal)';

/** Report summary pages (totals bar + filters + footer breathing room) */
export const PL_TABLE_SCROLL_HEIGHT_REPORT = 'var(--pl-table-scroll-height-report)';

export function resolveTableMaxHeight(
  maxHeight?: number | string,
  viewportScroll = true
): number | string | undefined {
  if (maxHeight != null) return maxHeight;
  if (!viewportScroll) return undefined;
  return PL_TABLE_SCROLL_HEIGHT;
}
