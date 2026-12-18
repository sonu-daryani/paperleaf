// Turn a Prisma row into the API shape: snake_case keys, `id` = public uuid, numbers instead of Decimals.
const HIDDEN = new Set(['uuid', 'deletedAt', 'hashedPassword', 'password']);

const snake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

export function toPublic(value: any, extraHidden: string[] = []): any {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((v) => toPublic(v, extraHidden));
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    if (typeof value.toNumber === 'function') return value.toNumber(); // Prisma.Decimal
    const out: Record<string, any> = {};
    if (value.uuid) out.id = value.uuid;
    for (const [k, v] of Object.entries(value)) {
      if (k === 'id' && value.uuid) continue;
      if (HIDDEN.has(k) || extraHidden.includes(k)) continue;
      out[snake(k)] = toPublic(v, extraHidden);
    }
    return out;
  }
  return value;
}

export function paginated(items: any[], total: number, page: number, limit: number) {
  return {
    items,
    total,
    page,
    total_pages: limit > 0 ? Math.ceil(total / limit) : 1,
    page_size: limit,
  };
}

export const num = (v: any): number | null =>
  v === null || v === undefined ? null : typeof v?.toNumber === 'function' ? v.toNumber() : Number(v);
