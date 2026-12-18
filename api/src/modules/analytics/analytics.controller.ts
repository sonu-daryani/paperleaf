import { Controller, Get, Query } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { CurrentUser, RequirePermission } from '../../auth/auth.guard';
import { AuthUser } from '../../auth/auth.types';

const DAY = 86_400_000;
const RANGES: Record<string, { days: number; bucket: 'day' | 'week' | 'month' }> = {
  '7d': { days: 7, bucket: 'day' },
  '30d': { days: 30, bucket: 'day' },
  '90d': { days: 90, bucket: 'week' },
  '1y': { days: 365, bucket: 'month' },
};
const PENDING = ['pending_ack_request_to', 'in_progress', 'dispatch', 'in_transit', 'delivered', 'pending_ack_receive'];

const isHq = (u: AuthUser) => !u.branchIds.length && !u.subcentreIds.length;
const scopeOf = (u: AuthUser) => (u.branchIds.length ? 'branch' : u.subcentreIds.length ? 'subcentre' : 'hq');
const day = (d: Date) => d.toISOString().slice(0, 10);

function bucketStart(d: Date, bucket: 'day' | 'week' | 'month') {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  if (bucket === 'week') x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  if (bucket === 'month') x.setUTCDate(1);
  return x;
}

function nextBucket(d: Date, bucket: 'day' | 'week' | 'month') {
  const x = new Date(d);
  if (bucket === 'day') x.setUTCDate(x.getUTCDate() + 1);
  else if (bucket === 'week') x.setUTCDate(x.getUTCDate() + 7);
  else x.setUTCMonth(x.getUTCMonth() + 1);
  return x;
}

function flowOf(r: { fromEntityType: string; toEntityType: string }) {
  if (r.fromEntityType === 'vendor') return 'Vendor to HQ';
  if (r.fromEntityType === 'subcentre') return 'Sub-centre to HQ';
  if (r.fromEntityType === 'branch' && r.toEntityType === 'hq') return 'Branch to HQ';
  return 'Branch to sub-centre';
}

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  @RequirePermission('requisition:read')
  async overview(@CurrentUser() user: AuthUser, @Query('range') rangeKey = '30d') {
    const cfg = RANGES[rangeKey] ?? RANGES['30d'];
    const to = new Date();
    const from = new Date(to.getTime() - cfg.days * DAY);
    const prevFrom = new Date(from.getTime() - cfg.days * DAY);

    const visible: Prisma.RequisitionWhereInput[] = [];
    if (!isHq(user)) {
      visible.push({ createdByUserId: user.id });
      if (user.branchIds.length) visible.push({ fromEntityType: 'branch', fromBranchId: { in: user.branchIds } });
      if (user.subcentreIds.length) {
        visible.push({ fromEntityType: 'subcentre', fromSubcentreId: { in: user.subcentreIds } });
        visible.push({ toEntityType: 'subcentre', toSubcentreId: { in: user.subcentreIds } });
      }
    }
    const reqs = await this.prisma.requisition.findMany({
      where: { createdAt: { gte: prevFrom }, ...(visible.length ? { OR: visible } : {}) },
      include: { items: { include: { product: { include: { category: true } } } } },
      orderBy: { createdAt: 'asc' },
    });

    const valueOf = (r: (typeof reqs)[number]) =>
      r.items.reduce((s, i) => s + i.quantity * Number(i.unitPrice ?? i.product?.inr ?? 0), 0) + Number(r.adjustment ?? 0);

    const cur = reqs.filter((r) => r.createdAt >= from);
    const prev = reqs.filter((r) => r.createdAt < from);

    const summarise = (rows: typeof reqs) => {
      const done = rows.filter((r) => r.status === 'completed');
      const hours = done.filter((r) => r.receivedAckAt).map((r) => (r.receivedAckAt!.getTime() - r.createdAt.getTime()) / 3_600_000);
      return {
        requisitions: rows.length,
        completed: done.length,
        pending: rows.filter((r) => PENDING.includes(r.status)).length,
        orderValue: Math.round(rows.reduce((s, r) => s + valueOf(r), 0)),
        completionRate: rows.length ? Math.round((done.length / rows.length) * 1000) / 10 : 0,
        avgFulfilmentHours: hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : 0,
      };
    };
    const now = summarise(cur);
    const before = summarise(prev);

    // Trend, filled so empty buckets show as zero.
    const buckets = new Map<string, { date: string; requisitions: number; completed: number; value: number; received: number; awaiting: number }>();
    for (let d = bucketStart(from, cfg.bucket); d <= to; d = nextBucket(d, cfg.bucket)) {
      buckets.set(day(d), { date: day(d), requisitions: 0, completed: 0, value: 0, received: 0, awaiting: 0 });
    }
    for (const r of cur) {
      const b = buckets.get(day(bucketStart(r.createdAt, cfg.bucket)));
      if (!b) continue;
      b.requisitions += 1;
      if (r.status === 'completed') b.completed += 1;
      b.value += valueOf(r);
    }

    // Payments the user can see.
    const payVisible: Prisma.PaymentLedgerEntryWhereInput[] = [];
    if (!isHq(user)) {
      payVisible.push({ createdByUserId: user.id });
      if (user.branchIds.length) payVisible.push({ entityType: 'branch', entityBranchId: { in: user.branchIds } });
      if (user.subcentreIds.length) {
        payVisible.push({ entityType: 'subcentre', entitySubcentreId: { in: user.subcentreIds } });
        payVisible.push({ toEntityType: 'subcentre', toSubcentreId: { in: user.subcentreIds } });
      }
    }
    const pays = await this.prisma.paymentLedgerEntry.findMany({
      where: { paymentType: 'payment_out', ledgerDate: { gte: prevFrom }, ...(payVisible.length ? { OR: payVisible } : {}) },
    });
    let received = 0;
    let awaiting = 0;
    let prevReceived = 0;
    for (const p of pays) {
      const amt = Math.abs(Number(p.amount));
      if (p.ledgerDate < from) {
        if (p.status === 'acknowledged') prevReceived += amt;
        continue;
      }
      const b = buckets.get(day(bucketStart(p.ledgerDate, cfg.bucket)));
      if (p.status === 'acknowledged') {
        received += amt;
        if (b) b.received += amt;
      } else {
        awaiting += amt;
        if (b) b.awaiting += amt;
      }
    }

    const status = new Map<string, number>();
    const flow = new Map<string, { count: number; value: number }>();
    const products = new Map<number, { productId: number; code: string; name: string; quantity: number; value: number }>();
    const categories = new Map<string, number>();
    for (const r of cur) {
      status.set(r.status, (status.get(r.status) ?? 0) + 1);
      const f = flow.get(flowOf(r)) ?? { count: 0, value: 0 };
      f.count += 1;
      f.value += valueOf(r);
      flow.set(flowOf(r), f);
      if (r.status !== 'completed') continue;
      for (const i of r.items) {
        const line = i.quantity * Number(i.unitPrice ?? i.product?.inr ?? 0);
        const p = products.get(i.productId) ?? { productId: i.productId, code: i.product?.code ?? '', name: i.product?.name ?? '', quantity: 0, value: 0 };
        p.quantity += i.quantity;
        p.value += line;
        products.set(i.productId, p);
        const cat = i.product?.category?.name ?? 'Uncategorised';
        categories.set(cat, (categories.get(cat) ?? 0) + line);
      }
    }

    const lowStock = await this.lowStock(user);
    const recent = [...cur, ...prev].slice(-8).reverse().map((r) => ({
      id: r.id,
      reference: r.reference,
      invoiceNum: r.invoiceNum,
      flow: flowOf(r),
      status: r.status,
      value: Math.round(valueOf(r)),
      createdAt: r.createdAt.toISOString(),
    }));

    return {
      range: rangeKey in RANGES ? rangeKey : '30d',
      bucket: cfg.bucket,
      scope: scopeOf(user),
      from: from.toISOString(),
      to: to.toISOString(),
      kpis: {
        requisitions: { value: now.requisitions, previous: before.requisitions },
        completed: { value: now.completed, previous: before.completed },
        pending: { value: now.pending, previous: before.pending },
        orderValue: { value: now.orderValue, previous: before.orderValue },
        completionRate: { value: now.completionRate, previous: before.completionRate },
        avgFulfilmentHours: { value: now.avgFulfilmentHours, previous: before.avgFulfilmentHours },
        paymentsReceived: { value: Math.round(received), previous: Math.round(prevReceived) },
        paymentsAwaiting: { value: Math.round(awaiting), previous: 0 },
      },
      trend: [...buckets.values()].map((b) => ({ ...b, value: Math.round(b.value), received: Math.round(b.received), awaiting: Math.round(b.awaiting) })),
      statusBreakdown: [...status.entries()].map(([name, count]) => ({ status: name, count })).sort((a, b) => b.count - a.count),
      flowBreakdown: [...flow.entries()].map(([name, f]) => ({ flow: name, count: f.count, value: Math.round(f.value) })),
      topProducts: [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 6).map((p) => ({ ...p, value: Math.round(p.value) })),
      categoryMix: [...categories.entries()].map(([name, value]) => ({ category: name, value: Math.round(value) })).sort((a, b) => b.value - a.value),
      lowStock,
      recent,
    };
  }

  // Products the user's entity holds the least of, as a quick restock signal.
  private async lowStock(user: AuthUser) {
    const type = scopeOf(user);
    const rows =
      type === 'hq'
        ? await this.prisma.$queryRaw<{ product_id: number; qty: bigint }[]>(Prisma.sql`
            SELECT p.id AS product_id,
              COALESCE((SELECT SUM(ri.quantity) FROM requisition_items ri JOIN requisitions r ON r.id = ri.requisition_id
                        WHERE ri.product_id = p.id AND r.status = 'completed' AND r.from_entity_type = 'vendor' AND r.to_entity_type = 'hq'), 0)
              - COALESCE((SELECT SUM(ri.quantity) FROM requisition_items ri JOIN requisitions r ON r.id = ri.requisition_id
                        WHERE ri.product_id = p.id AND r.status = 'completed' AND r.to_entity_type = 'hq' AND r.from_entity_type IN ('subcentre','branch')), 0) AS qty
            FROM products p WHERE p.deleted_at IS NULL`)
        : type === 'subcentre'
          ? await this.prisma.$queryRaw<{ product_id: number; qty: bigint }[]>(Prisma.sql`
              SELECT p.id AS product_id,
                COALESCE((SELECT SUM(ri.quantity) FROM requisition_items ri JOIN requisitions r ON r.id = ri.requisition_id
                          WHERE ri.product_id = p.id AND r.status = 'completed' AND r.from_subcentre_id = ${user.subcentreIds[0]} AND r.to_entity_type = 'hq'), 0)
                - COALESCE((SELECT SUM(ri.quantity) FROM requisition_items ri JOIN requisitions r ON r.id = ri.requisition_id
                          WHERE ri.product_id = p.id AND r.status = 'completed' AND r.to_subcentre_id = ${user.subcentreIds[0]} AND r.to_entity_type = 'subcentre'), 0) AS qty
              FROM products p WHERE p.deleted_at IS NULL`)
          : await this.prisma.$queryRaw<{ product_id: number; qty: bigint }[]>(Prisma.sql`
              SELECT p.id AS product_id,
                COALESCE((SELECT SUM(ri.quantity) FROM requisition_items ri JOIN requisitions r ON r.id = ri.requisition_id
                          WHERE ri.product_id = p.id AND r.status = 'completed' AND r.from_branch_id = ${user.branchIds[0]}), 0) AS qty
              FROM products p WHERE p.deleted_at IS NULL`);
    const held = rows.map((r) => ({ productId: r.product_id, quantity: Number(r.qty) })).filter((r) => r.quantity > 0);
    held.sort((a, b) => a.quantity - b.quantity);
    const low = held.slice(0, 5);
    const products = await this.prisma.product.findMany({ where: { id: { in: low.map((l) => l.productId) } } });
    const byId = new Map(products.map((p) => [p.id, p]));
    return low.map((l) => ({ productId: l.productId, code: byId.get(l.productId)?.code ?? '', name: byId.get(l.productId)?.name ?? '', quantity: l.quantity }));
  }
}
