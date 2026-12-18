import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { resolvePk, resolvePkOptional } from '../../common/resolve';
import { CurrentUser, RequirePermission } from '../../auth/auth.guard';
import { AuthUser } from '../../auth/auth.types';

type Entry = Prisma.PaymentLedgerEntryGetPayload<object>;

const CATEGORIES = ['publication_sc_hq', 'publication_br_sc'];
const PAYMENT_TYPES = ['payment_in', 'payment_out', 'adjustment'];
const iso = (d?: Date | null) => (d ? d.toISOString() : null);
const isHq = (u: AuthUser) => !u.branchIds.length && !u.subcentreIds.length;
const pick = (data: any, ...keys: string[]) => {
  for (const k of keys) if (data?.[k] !== undefined && data?.[k] !== null) return data[k];
  return null;
};
const has = (data: any, ...keys: string[]) => keys.some((k) => data && k in data);
const clean = (v: any) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const date = (v?: string) => (v ? new Date(v) : undefined);

function canView(u: AuthUser, e: Entry) {
  if (e.createdByUserId === u.id) return true;
  if (e.entityType === 'branch' && e.entityBranchId != null && u.branchIds.includes(e.entityBranchId)) return true;
  if (e.entityType === 'subcentre' && e.entitySubcentreId != null && u.subcentreIds.includes(e.entitySubcentreId)) return true;
  if (e.entityType === 'hq' && isHq(u)) return true;
  const to = (e.toEntityType ?? '').toLowerCase();
  if (to === 'subcentre' && e.toSubcentreId != null && u.subcentreIds.includes(e.toSubcentreId)) return true;
  if (to === 'hq' && isHq(u)) return true;
  return false;
}

function canAcknowledge(u: AuthUser, e: Entry) {
  const to = (e.toEntityType ?? '').toLowerCase();
  if (to === 'hq') return isHq(u);
  if (to === 'subcentre' && e.toSubcentreId != null) return u.subcentreIds.includes(e.toSubcentreId);
  return false;
}

interface Filters {
  user?: AuthUser;
  seeAll?: boolean;
  entityType?: string;
  entityBranchId?: number | null;
  entitySubcentreId?: number | null;
  toSubcentreId?: number | null;
  paymentType?: string;
  category?: string;
  status?: string;
  from?: Date;
  to?: Date;
}

function listWhere(f: Filters): Prisma.PaymentLedgerEntryWhereInput {
  const and: Prisma.PaymentLedgerEntryWhereInput[] = [];
  if (!f.seeAll && f.user) {
    const u = f.user;
    const visible: Prisma.PaymentLedgerEntryWhereInput[] = [{ createdByUserId: u.id }];
    if (u.branchIds.length) visible.push({ entityType: 'branch', entityBranchId: { in: u.branchIds } });
    if (u.subcentreIds.length) {
      visible.push({ entityType: 'subcentre', entitySubcentreId: { in: u.subcentreIds } });
      visible.push({ toEntityType: 'subcentre', toSubcentreId: { in: u.subcentreIds } });
    }
    if (isHq(u)) visible.push({ entityType: 'hq' }, { toEntityType: 'hq' });
    and.push({ OR: visible });
  }
  if (f.entityType) and.push({ entityType: f.entityType });
  if (f.entityBranchId != null) and.push({ entityBranchId: f.entityBranchId });
  if (f.entitySubcentreId != null) and.push({ entitySubcentreId: f.entitySubcentreId });
  if (f.toSubcentreId != null) and.push({ toSubcentreId: f.toSubcentreId });
  const category = (f.category ?? '').trim().toLowerCase() || null;
  if (category) and.push({ category });
  // Publication pages only count payment_out rows so the mirrored payment_in rows aren't doubled.
  const paymentType = (f.paymentType ?? '').trim().toLowerCase() || (category && CATEGORIES.includes(category) ? 'payment_out' : null);
  if (paymentType) and.push({ paymentType });
  if (f.status) and.push({ status: f.status });
  if (f.from) and.push({ ledgerDate: { gte: f.from } });
  if (f.to) and.push({ ledgerDate: { lte: f.to } });
  return and.length ? { AND: and } : {};
}

/** Acknowledged payout rows for the payment summary (SC to HQ, or BR to SC). Null means nothing can match. */
function payoutWhere(opts: { type: string; branchId?: number | null; subcentreId?: number | null; category?: string; status: string; from?: Date; to?: Date }) {
  const and: Prisma.PaymentLedgerEntryWhereInput[] = [{ status: opts.status }, { paymentType: 'payment_out' }];
  if (opts.category) and.push({ category: opts.category });
  if (opts.from) and.push({ ledgerDate: { gte: opts.from } });
  if (opts.to) and.push({ ledgerDate: { lte: opts.to } });
  if (opts.type === 'hq') {
    and.push({ toEntityType: 'hq' }, { entityType: 'subcentre' });
    if (!opts.category) and.push({ category: 'publication_sc_hq' });
    else if (opts.category !== 'publication_sc_hq') return null;
    if (opts.subcentreId != null) and.push({ entitySubcentreId: opts.subcentreId });
  } else if (opts.type === 'subcentre') {
    if (opts.subcentreId == null) return null;
    and.push({ toEntityType: 'subcentre', toSubcentreId: opts.subcentreId, entityType: 'branch' });
    if (!opts.category) and.push({ category: 'publication_br_sc' });
    else if (opts.category !== 'publication_br_sc') return null;
    if (opts.branchId != null) and.push({ entityBranchId: opts.branchId });
  } else {
    return null;
  }
  return { AND: and } as Prisma.PaymentLedgerEntryWhereInput;
}

@Controller('payment-ledger')
export class PaymentLedgerController {
  constructor(private readonly prisma: PrismaService) {}

  private async format(e: Entry) {
    const [branch, sc, toSc] = await Promise.all([
      e.entityType === 'branch' && e.entityBranchId ? this.prisma.branch.findUnique({ where: { id: e.entityBranchId } }) : null,
      e.entityType === 'subcentre' && e.entitySubcentreId ? this.prisma.subCentre.findUnique({ where: { id: e.entitySubcentreId } }) : null,
      e.toEntityType === 'subcentre' && e.toSubcentreId ? this.prisma.subCentre.findUnique({ where: { id: e.toSubcentreId } }) : null,
    ]);
    return {
      id: e.id,
      entity_type: e.entityType,
      entity_branch_id: e.entityBranchId,
      entity_subcentre_id: e.entitySubcentreId,
      amount: Number(e.amount),
      payment_type: e.paymentType,
      reference_type: e.referenceType,
      reference_id: e.referenceId,
      ledger_date: iso(e.ledgerDate),
      description: e.description,
      created_at: iso(e.createdAt),
      created_by_user_id: e.createdByUserId,
      category: e.category,
      to_entity_type: e.toEntityType,
      to_subcentre_id: e.toSubcentreId,
      status: e.status,
      acknowledged_at: iso(e.acknowledgedAt),
      acknowledged_by_user_id: e.acknowledgedByUserId,
      transaction_image_url: e.transactionImageUrl,
      transaction_image_url_2: e.transactionImageUrl2,
      entity_branch_name: branch?.name ?? null,
      entity_subcentre_name: sc?.name ?? null,
      to_subcentre_name: toSc?.name ?? null,
    };
  }

  private async page(where: Prisma.PaymentLedgerEntryWhereInput, page: number, limit: number) {
    const [rows, total] = await Promise.all([
      this.prisma.paymentLedgerEntry.findMany({ where, orderBy: { ledgerDate: 'desc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.paymentLedgerEntry.count({ where }),
    ]);
    return { items: await Promise.all(rows.map((r) => this.format(r))), total, page, total_pages: Math.max(1, Math.ceil(total / limit)), page_size: limit };
  }

  private async sumAbs(where: Prisma.PaymentLedgerEntryWhereInput) {
    const r = await this.prisma.paymentLedgerEntry.findMany({ where, select: { amount: true } });
    return { amount: r.reduce((s, x) => s + Math.abs(Number(x.amount)), 0), count: r.length };
  }

  @Get('publication-totals')
  @RequirePermission('payment_ledger:read')
  async publicationTotals(@CurrentUser() user: AuthUser, @Query() q: any) {
    const category = String(q.category ?? '').trim().toLowerCase();
    if (!CATEGORIES.includes(category)) throw new BadRequestException('category must be publication_sc_hq or publication_br_sc');
    const base: Filters = {
      user,
      seeAll: isHq(user),
      entityType: q.entity_type,
      entityBranchId: await resolvePkOptional(this.prisma, 'branch', q.entity_branch_id),
      entitySubcentreId: await resolvePkOptional(this.prisma, 'subCentre', q.entity_subcentre_id),
      toSubcentreId: await resolvePkOptional(this.prisma, 'subCentre', q.to_subcentre_id),
      paymentType: 'payment_out',
      category,
      from: date(q.from_date),
      to: date(q.to_date),
    };
    const got = await this.sumAbs({ AND: [listWhere(base), { status: 'acknowledged' }] });
    const wait = await this.sumAbs({ AND: [listWhere(base), { status: 'pending_ack' }] });
    return {
      received: got.amount,
      awaiting: wait.amount,
      total: got.amount + wait.amount,
      received_count: got.count,
      awaiting_count: wait.count,
      total_count: got.count + wait.count,
    };
  }

  // Sales value of completed requisitions, valued at the line price or the catalogue price.
  private async initiated(type: string, branchId?: number | null, subcentreId?: number | null, from?: Date, to?: Date) {
    const conds: Prisma.Sql[] = [Prisma.sql`r.status = 'completed'`];
    const sold = Prisma.sql`COALESCE(r.received_ack_at, r.updated_at, r.created_at)`;
    if (from) conds.push(Prisma.sql`${sold} >= ${from}`);
    if (to) conds.push(Prisma.sql`${sold} <= ${to}`);
    if (type === 'hq') {
      conds.push(Prisma.sql`r.to_entity_type = 'hq' AND r.from_entity_type IN ('subcentre','branch')`);
      if (subcentreId != null && branchId != null) conds.push(Prisma.sql`((r.from_entity_type = 'subcentre' AND r.from_subcentre_id = ${subcentreId}) OR (r.from_entity_type = 'branch' AND r.from_branch_id = ${branchId}))`);
      else if (subcentreId != null) conds.push(Prisma.sql`r.from_entity_type = 'subcentre' AND r.from_subcentre_id = ${subcentreId}`);
      else if (branchId != null) conds.push(Prisma.sql`r.from_entity_type = 'branch' AND r.from_branch_id = ${branchId}`);
    } else if (type === 'subcentre') {
      if (subcentreId == null) return 0;
      conds.push(Prisma.sql`r.to_entity_type = 'subcentre' AND r.to_subcentre_id = ${subcentreId} AND r.from_entity_type = 'branch'`);
      if (branchId != null) conds.push(Prisma.sql`r.from_branch_id = ${branchId}`);
    } else if (type === 'branch') {
      if (branchId == null) return 0;
      conds.push(Prisma.sql`r.from_entity_type = 'branch' AND r.from_branch_id = ${branchId} AND r.to_entity_type IN ('subcentre','hq')`);
    } else {
      return 0;
    }
    const rows = await this.prisma.$queryRaw<{ total: number | null }[]>(Prisma.sql`
      SELECT COALESCE(SUM(ri.quantity * COALESCE(ri.unit_price, p.inr, p.price, 0)), 0) AS total
      FROM requisition_items ri
      JOIN requisitions r ON r.id = ri.requisition_id
      JOIN products p ON p.id = ri.product_id
      WHERE ${Prisma.join(conds, ' AND ')}`);
    return Number(rows[0]?.total ?? 0);
  }

  private async returned(type: string, branchId?: number | null, subcentreId?: number | null, from?: Date, to?: Date) {
    const conds: Prisma.Sql[] = [Prisma.sql`s.status = 'acknowledged'`];
    if (from) conds.push(Prisma.sql`s.acknowledged_at >= ${from}`);
    if (to) conds.push(Prisma.sql`s.acknowledged_at <= ${to}`);
    if (type === 'hq') {
      conds.push(Prisma.sql`s.to_entity_type = 'hq'`);
      if (subcentreId != null && branchId != null) conds.push(Prisma.sql`(s.from_subcentre_id = ${subcentreId} OR s.from_branch_id = ${branchId})`);
      else if (subcentreId != null) conds.push(Prisma.sql`s.from_subcentre_id = ${subcentreId}`);
      else if (branchId != null) conds.push(Prisma.sql`s.from_branch_id = ${branchId}`);
    } else if (type === 'subcentre') {
      if (subcentreId == null) return 0;
      conds.push(Prisma.sql`s.to_entity_type = 'subcentre' AND s.to_subcentre_id = ${subcentreId}`);
      if (branchId != null) conds.push(Prisma.sql`s.from_branch_id = ${branchId}`);
    } else {
      return 0;
    }
    const rows = await this.prisma.$queryRaw<{ total: number | null }[]>(Prisma.sql`
      SELECT COALESCE(SUM(si.quantity * COALESCE(p.inr, p.price, 0)), 0) AS total
      FROM stock_return_request_items si
      JOIN stock_return_requests s ON s.id = si.stock_return_request_id
      JOIN products p ON p.id = si.product_id
      WHERE ${Prisma.join(conds, ' AND ')}`);
    return Number(rows[0]?.total ?? 0);
  }

  @Get('summary-totals')
  @RequirePermission('payment_ledger:read')
  async summaryTotals(@CurrentUser() user: AuthUser, @Query() q: any) {
    let type = String(q.summary_entity_type ?? '').trim().toLowerCase();
    if (!['hq', 'branch', 'subcentre'].includes(type)) throw new BadRequestException('summary_entity_type must be hq, branch, or subcentre');
    const branchId = await resolvePkOptional(this.prisma, 'branch', q.summary_branch_id);
    const subcentreId = await resolvePkOptional(this.prisma, 'subCentre', q.summary_subcentre_id);
    const empty = { payment_initiated: 0, payment_received: 0, stock_return_amount: 0, pending_payment: 0 };

    let b = branchId;
    let s = subcentreId;
    if (user.branchIds.length) {
      type = 'branch';
      if (branchId != null && !user.branchIds.includes(branchId)) return empty;
      b = branchId ?? (user.branchIds.length === 1 ? user.branchIds[0] : null);
      s = null;
    } else if (user.subcentreIds.length) {
      type = 'subcentre';
      if (subcentreId != null && !user.subcentreIds.includes(subcentreId)) return empty;
      s = subcentreId ?? (user.subcentreIds.length === 1 ? user.subcentreIds[0] : null);
    }
    const from = date(q.from_date);
    const to = date(q.to_date);
    const initiated = await this.initiated(type, b, s, from, to);
    const where = payoutWhere({ type, branchId: b, subcentreId: s, category: q.category, status: 'acknowledged', from, to });
    const received = where ? (await this.sumAbs(where)).amount : 0;
    const stockReturn = await this.returned(type, b, s, from, to);
    return { payment_initiated: initiated, payment_received: received, stock_return_amount: stockReturn, pending_payment: initiated - received - stockReturn };
  }

  @Get()
  @RequirePermission('payment_ledger:read')
  async list(@CurrentUser() user: AuthUser, @Query() q: any) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const seeAll = isHq(user);
    const from = date(q.from_date);
    const to = date(q.to_date);

    if (q.summary_entity_type) {
      const type = String(q.summary_entity_type).trim().toLowerCase();
      if (!['hq', 'branch', 'subcentre'].includes(type)) throw new BadRequestException('summary_entity_type must be hq, branch, or subcentre');
      const where = payoutWhere({
        type,
        branchId: await resolvePkOptional(this.prisma, 'branch', q.summary_branch_id),
        subcentreId: await resolvePkOptional(this.prisma, 'subCentre', q.summary_subcentre_id),
        category: q.category,
        status: 'acknowledged',
        from,
        to,
      });
      if (!where) return { items: [], total: 0, page, total_pages: 1, page_size: limit };
      const and: Prisma.PaymentLedgerEntryWhereInput[] = [where];
      if (!seeAll) {
        const visible: Prisma.PaymentLedgerEntryWhereInput[] = [{ createdByUserId: user.id }];
        if (user.branchIds.length) visible.push({ entityType: 'branch', entityBranchId: { in: user.branchIds } });
        if (user.subcentreIds.length) visible.push({ entityType: 'subcentre', entitySubcentreId: { in: user.subcentreIds } });
        and.push({ OR: visible });
      }
      return this.page({ AND: and }, page, limit);
    }

    const where = listWhere({
      user,
      seeAll,
      entityType: q.entity_type,
      entityBranchId: await resolvePkOptional(this.prisma, 'branch', q.entity_branch_id),
      entitySubcentreId: await resolvePkOptional(this.prisma, 'subCentre', q.entity_subcentre_id),
      toSubcentreId: await resolvePkOptional(this.prisma, 'subCentre', q.to_subcentre_id),
      paymentType: q.payment_type,
      category: q.category,
      status: q.status,
      from,
      to,
    });
    return this.page(where, page, limit);
  }

  @Post()
  @HttpCode(201)
  @RequirePermission('payment_ledger:write')
  async create(@CurrentUser() user: AuthUser, @Body() body: any) {
    const entityType = String(pick(body, 'entityType', 'entity_type') ?? '').trim().toLowerCase();
    if (!['branch', 'subcentre', 'hq'].includes(entityType)) throw new BadRequestException('entityType must be branch, subcentre, or hq');
    const branchId = pick(body, 'entityBranchId', 'entity_branch_id');
    const subcentreId = pick(body, 'entitySubcentreId', 'entity_subcentre_id');
    if (entityType === 'branch' && !branchId) throw new BadRequestException('entityBranchId required when entityType is branch');
    if (entityType === 'subcentre' && !subcentreId) throw new BadRequestException('entitySubcentreId required when entityType is subcentre');
    const paymentType = String(pick(body, 'paymentType', 'payment_type') ?? '').trim().toLowerCase();
    if (!PAYMENT_TYPES.includes(paymentType)) throw new BadRequestException('paymentType must be payment_in, payment_out, or adjustment');
    const category = clean(body?.category);
    if (category && !CATEGORIES.includes(category)) throw new BadRequestException('category must be publication_sc_hq or publication_br_sc when set');

    const toSub = pick(body, 'toSubcentreId', 'to_subcentre_id');
    const ledgerDate = pick(body, 'ledgerDate', 'ledger_date');
    const created = await this.prisma.paymentLedgerEntry.create({
      data: {
        entityType,
        entityBranchId: branchId ? await resolvePk(this.prisma, 'branch', branchId, 'Branch not found') : null,
        entitySubcentreId: subcentreId ? await resolvePk(this.prisma, 'subCentre', subcentreId, 'Sub-centre not found') : null,
        amount: Number(body.amount ?? 0),
        paymentType,
        referenceType: pick(body, 'referenceType', 'reference_type'),
        referenceId: pick(body, 'referenceId', 'reference_id'),
        ledgerDate: ledgerDate ? new Date(ledgerDate) : new Date(),
        description: body.description ?? null,
        createdByUserId: user.id,
        category,
        toEntityType: clean(pick(body, 'toEntityType', 'to_entity_type')),
        toSubcentreId: toSub ? await resolvePk(this.prisma, 'subCentre', toSub, 'Sub-centre not found') : null,
        status: 'pending_ack',
        transactionImageUrl: clean(pick(body, 'transactionImageUrl', 'transaction_image_url')),
        transactionImageUrl2: clean(pick(body, 'transactionImageUrl2', 'transaction_image_url_2')),
      },
    });
    return this.format(created);
  }

  private async entry(raw: string) {
    const id = (raw ?? '').trim();
    const e = /^\d+$/.test(id) ? await this.prisma.paymentLedgerEntry.findUnique({ where: { id: Number(id) } }) : null;
    if (!e) throw new NotFoundException('Payment ledger entry not found');
    return e;
  }

  @Get(':id')
  @RequirePermission('payment_ledger:read')
  async get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const e = await this.entry(id);
    if (!canView(user, e)) throw new ForbiddenException('You can only view payments for your assigned entity');
    return this.format(e);
  }

  @Patch(':id')
  @RequirePermission('payment_ledger:update')
  async update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: any) {
    const e = await this.entry(id);
    if (!canView(user, e)) throw new ForbiddenException('You can only update payments for your assigned entity');
    if (e.status === 'acknowledged') throw new BadRequestException('Cannot edit an acknowledged entry');

    const data: Prisma.PaymentLedgerEntryUncheckedUpdateInput = {};
    if (has(body, 'entityType', 'entity_type')) {
      const t = String(pick(body, 'entityType', 'entity_type') ?? '').trim().toLowerCase() || e.entityType;
      if (!['branch', 'subcentre', 'hq'].includes(t)) throw new BadRequestException('entityType must be branch, subcentre, or hq');
      data.entityType = t;
      if (t === 'branch') {
        data.entityBranchId = pick(body, 'entityBranchId', 'entity_branch_id') ?? e.entityBranchId;
        data.entitySubcentreId = null;
      } else if (t === 'subcentre') {
        data.entitySubcentreId = pick(body, 'entitySubcentreId', 'entity_subcentre_id') ?? e.entitySubcentreId;
        data.entityBranchId = null;
      } else {
        data.entityBranchId = null;
        data.entitySubcentreId = null;
      }
    } else {
      if (has(body, 'entityBranchId', 'entity_branch_id')) data.entityBranchId = pick(body, 'entityBranchId', 'entity_branch_id');
      if (has(body, 'entitySubcentreId', 'entity_subcentre_id')) data.entitySubcentreId = pick(body, 'entitySubcentreId', 'entity_subcentre_id');
    }
    if (has(body, 'amount')) data.amount = Number(body.amount);
    if (has(body, 'paymentType', 'payment_type')) {
      const pt = String(pick(body, 'paymentType', 'payment_type') ?? '').trim().toLowerCase();
      if (pt && !PAYMENT_TYPES.includes(pt)) throw new BadRequestException('paymentType must be payment_in, payment_out, or adjustment');
      if (pt) data.paymentType = pt;
    }
    if (has(body, 'referenceType', 'reference_type')) data.referenceType = pick(body, 'referenceType', 'reference_type');
    if (has(body, 'referenceId', 'reference_id')) data.referenceId = pick(body, 'referenceId', 'reference_id');
    if (has(body, 'ledgerDate', 'ledger_date')) {
      const ld = pick(body, 'ledgerDate', 'ledger_date');
      if (ld) data.ledgerDate = new Date(ld);
    }
    if (has(body, 'description')) data.description = body.description ?? null;
    if (has(body, 'category')) {
      const c = clean(body.category);
      if (c && !CATEGORIES.includes(c)) throw new BadRequestException('category must be publication_sc_hq or publication_br_sc when set');
      data.category = c;
    }
    if (has(body, 'toEntityType', 'to_entity_type')) data.toEntityType = clean(pick(body, 'toEntityType', 'to_entity_type'));
    if (has(body, 'toSubcentreId', 'to_subcentre_id')) data.toSubcentreId = pick(body, 'toSubcentreId', 'to_subcentre_id');
    if (has(body, 'transactionImageUrl', 'transaction_image_url')) data.transactionImageUrl = clean(pick(body, 'transactionImageUrl', 'transaction_image_url'));
    if (has(body, 'transactionImageUrl2', 'transaction_image_url_2')) data.transactionImageUrl2 = clean(pick(body, 'transactionImageUrl2', 'transaction_image_url_2'));

    return this.format(await this.prisma.paymentLedgerEntry.update({ where: { id: e.id }, data }));
  }

  @Post(':id/acknowledge')
  @HttpCode(200)
  @RequirePermission('payment_ledger:write')
  async acknowledge(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const e = await this.entry(id);
    if (e.status === 'acknowledged') throw new BadRequestException('Entry is already acknowledged');
    if (!canAcknowledge(user, e)) throw new ForbiddenException('Only the recipient (To: HQ or To: Subcentre) can acknowledge this payment');
    return this.format(await this.prisma.paymentLedgerEntry.update({ where: { id: e.id }, data: { status: 'acknowledged', acknowledgedAt: new Date(), acknowledgedByUserId: user.id } }));
  }
}
