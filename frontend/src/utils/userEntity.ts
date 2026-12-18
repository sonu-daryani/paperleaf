/** Helpers for HQ / branch / subcentre / multi assignment from API user payloads. */

export interface UserAssignmentFields {
  entityType?: string | null;
  branchId?: number | null;
  subcentreId?: number | null;
  branchIds?: number[] | null;
  subcentreIds?: number[] | null;
}

export function getUserBranchIds(u: UserAssignmentFields): number[] {
  const list = u.branchIds;
  if (list && list.length > 0) return [...list];
  if (u.branchId != null) return [u.branchId];
  return [];
}

export function getUserSubcentreIds(u: UserAssignmentFields): number[] {
  const list = u.subcentreIds;
  if (list && list.length > 0) return [...list];
  if (u.subcentreId != null) return [u.subcentreId];
  return [];
}

/** True when the user has no branch or subcentre assignment (pure HQ context). */
export function isHqUserProfile(u: UserAssignmentFields | null | undefined): boolean {
  if (!u) return false;
  const et = (u.entityType ?? '').toLowerCase();
  if (et === 'hq') return true;
  return getUserBranchIds(u).length === 0 && getUserSubcentreIds(u).length === 0;
}
