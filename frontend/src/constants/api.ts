/**
 * Backend accepts max page size of 100. Frontend must never send limit > 100.
 */
export const MAX_PAGE_SIZE = 100;

export function capPageSize(limit: number): number {
  return Math.min(Math.max(1, Math.floor(limit)), MAX_PAGE_SIZE);
}
