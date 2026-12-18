/**
 * Build human-readable entity labels (Branch/Subcentre name instead of #id).
 * Maps use string keys (public UUID or numeric id string from API).
 */

/** Minimal fields for payment ledger From/To labels (prefer API display names). */
export type PaymentLedgerEntityFields = {
  entityType?: string;
  entityBranchId?: number | string | null;
  entitySubcentreId?: number | string | null;
  entityBranchName?: string | null;
  entitySubcentreName?: string | null;
  toEntityType?: string | null;
  toSubcentreId?: number | string | null;
  toSubcentreName?: string | null;
};

export type EntityLabelMaps = {
  branchIdToName: Record<string, string>;
  subcentreIdToName: Record<string, string>;
};

function getName(
  id: string | number | undefined | null,
  map: Record<string, string>
): string | undefined {
  if (id == null) return undefined;
  return map[String(id)];
}

/**
 * Label for payment/order ledger entity (from): "HQ" | "{Name} (Branch)" | "{Name} (Subcentre)".
 * Same format as Requisition listing (e.g. Orai (Branch), Agra (Subcentre)).
 */
export function getEntityLabel(
  entityType: string,
  entityBranchId?: number | string | null,
  entitySubcentreId?: number | string | null,
  maps?: EntityLabelMaps | null
): string {
  const et = (entityType ?? '').toLowerCase();
  if (et === 'hq') return 'HQ';
  if (et === 'branch' && entityBranchId != null) {
    const name = maps ? getName(entityBranchId, maps.branchIdToName) : undefined;
    return name ? `${name} (Branch)` : `Branch #${entityBranchId}`;
  }
  if (et === 'subcentre' && entitySubcentreId != null) {
    const name = maps ? getName(entitySubcentreId, maps.subcentreIdToName) : undefined;
    return name ? `${name} (Subcentre)` : `Subcentre #${entitySubcentreId}`;
  }
  return entityType || '—';
}

/**
 * Label for payment "To" entity: "HQ" | "{Name} (Subcentre)".
 * Same format as Requisition listing (e.g. Agra (Subcentre)).
 */
export function getToEntityLabel(
  toEntityType: string | undefined | null,
  toSubcentreId: number | string | undefined | null,
  maps?: EntityLabelMaps | null
): string {
  const to = (toEntityType ?? '').toLowerCase();
  if (to === 'hq') return 'HQ';
  if (to === 'subcentre' && toSubcentreId != null) {
    const name = maps ? getName(toSubcentreId, maps.subcentreIdToName) : undefined;
    return name ? `${name} (Subcentre)` : `Subcentre #${toSubcentreId}`;
  }
  return toEntityType || '—';
}

/** Payment ledger "From" — uses API names when present (no directory prefetch). */
export function paymentFromLabel(
  entry: PaymentLedgerEntityFields,
  maps?: EntityLabelMaps | null
): string {
  if (entry.entityType?.toLowerCase() === 'hq') return 'HQ';
  if (entry.entityBranchName) return `${entry.entityBranchName} (Branch)`;
  if (entry.entitySubcentreName) return `${entry.entitySubcentreName} (Subcentre)`;
  return getEntityLabel(entry.entityType ?? '', entry.entityBranchId, entry.entitySubcentreId, maps);
}

/** Payment ledger "To" — uses API names when present (no directory prefetch). */
export function paymentToLabel(
  entry: PaymentLedgerEntityFields,
  maps?: EntityLabelMaps | null
): string {
  if (entry.toEntityType?.toLowerCase() === 'hq') return 'HQ';
  if (entry.toSubcentreName) return `${entry.toSubcentreName} (Subcentre)`;
  return getToEntityLabel(entry.toEntityType, entry.toSubcentreId, maps);
}
