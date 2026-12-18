import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { resolvePk, resolvePkOptional } from '../../common/resolve';
import { CurrentUser, RequirePermission } from '../../auth/auth.guard';
import { AuthUser } from '../../auth/auth.types';
import { StockService } from '../requisitions/stock.service';

type Ret = Prisma.StockReturnRequestGetPayload<{ include: { items: true } }>;

const iso = (d?: Date | null) => (d ? d.toISOString() : null);
const entityType = (u: AuthUser) => (u.branchIds.length ? 'branch' : u.subcentreIds.length ? 'subcentre' : 'hq');
const isHq = (u: AuthUser) => !u.branchIds.length && !u.subcentreIds.length;

function isRecipient(u: AuthUser, r: Ret) {
  if (r.toEntityType === 'subcentre' && r.toSubcentreId != null) return u.subcentreIds.includes(r.toSubcentreId);
  if (r.toEntityType === 'hq') return isHq(u);
  return false;
}
function isRequester(u: AuthUser, r: Ret) {
  if (r.fromEntityType === 'branch' && r.fromBranchId != null) return u.branchIds.includes(r.fromBranchId);
  if (r.fromEntityType === 'subcentre' && r.fromSubcentreId != null) return u.subcentreIds.includes(r.fromSubcentreId);
  return false;
}
const canSee = (u: AuthUser, r: Ret) => isHq(u) || r.createdByUserId === u.id || isRequester(u, r) || isRecipient(u, r);

@Controller('stock-returns')
export class StockReturnsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stock: StockService,
  ) {}

  private pk(id: string) {
    return resolvePk(this.prisma, 'stockReturnRequest', id, 'Stock return request not found');
  }

  private async load(id: number): Promise<Ret> {
    const r = await this.prisma.stockReturnRequest.findUnique({ where: { id }, include: { items: true } });
    if (!r) throw new NotFoundException('Stock return request not found');
    return r;
  }

  private async format(r: Ret) {
    const [fromBranch, fromSub, toSub, products] = await Promise.all([
      r.fromBranchId ? this.prisma.branch.findUnique({ where: { id: r.fromBranchId } }) : null,
      r.fromSubcentreId ? this.prisma.subCentre.findUnique({ where: { id: r.fromSubcentreId } }) : null,
      r.toSubcentreId ? this.prisma.subCentre.findUnique({ where: { id: r.toSubcentreId } }) : null,
      this.prisma.product.findMany({ where: { id: { in: r.items.map((i) => i.productId) } } }),
    ]);
    const price = new Map(products.map((p) => [p.id, Number(p.inr ?? p.price ?? 0)]));
    const amount = r.items.reduce((sum, i) => sum + (price.get(i.productId) ?? 0) * i.quantity, 0);
    return {
      id: r.id,
      reference: r.reference,
      invoice_num: r.invoiceNum,
      from_entity_type: r.fromEntityType,
      from_branch_id: r.fromBranchId,
      from_subcentre_id: r.fromSubcentreId,
      to_entity_type: r.toEntityType,
      to_subcentre_id: r.toSubcentreId,
      status: r.status,
      amount,
      created_by_user_id: r.createdByUserId,
      created_at: iso(r.createdAt),
      acknowledged_at: iso(r.acknowledgedAt),
      acknowledged_by_user_id: r.acknowledgedByUserId,
      remarks: r.remarks,
      items: r.items.map((i) => ({ id: i.id, stock_return_request_id: i.stockReturnRequestId, product_id: i.productId, quantity: i.quantity, created_at: iso(i.createdAt) })),
      from_branch_code: fromBranch?.code ?? null,
      from_branch_name: fromBranch?.name ?? null,
      from_subcentre_code: fromSub?.code ?? null,
      from_subcentre_name: fromSub?.name ?? null,
      to_subcentre_code: toSub?.code ?? null,
      to_subcentre_name: toSub?.name ?? null,
    };
  }

  // Stock a branch or sub-centre user can still send back.
  private async returnable(user: AuthUser) {
    const type = entityType(user);
    if (type === 'branch') return this.stock.forEntity({ branchId: user.branchIds[0] });
    if (type === 'subcentre') return this.stock.forEntity({ subcentreId: user.subcentreIds[0] });
    return {};
  }

  @Post()
  @HttpCode(201)
  @RequirePermission('stock_return:write')
  async create(@CurrentUser() user: AuthUser, @Body() body: any) {
    const type = entityType(user);
    if (type === 'hq') throw new ForbiddenException('Only branch or subcentre can create stock return requests');
    if (!body?.items?.length) throw new BadRequestException('At least one item is required');

    const requested: Record<number, number> = {};
    for (const it of body.items) {
      const pid = Number(it.productId ?? it.product_id);
      if (!pid) continue;
      requested[pid] = (requested[pid] ?? 0) + Number(it.quantity ?? 0);
    }
    const available = await this.returnable(user);
    for (const [pid, qty] of Object.entries(requested)) {
      if (qty < 1) continue;
      const allowed = available[+pid] ?? 0;
      if (qty > allowed) {
        const p = await this.prisma.product.findUnique({ where: { id: +pid } });
        throw new BadRequestException(`${p?.name ?? `Product #${pid}`}: quantity (${qty}) exceeds available stock in (${allowed})`);
      }
    }

    let toEntity = String(body.toEntityType ?? body.to_entity_type ?? '').trim().toLowerCase();
    const toSub = body.toSubcentreId ?? body.to_subcentre_id;
    let data: Prisma.StockReturnRequestUncheckedCreateInput;
    let toSubPk: number | null = null;
    if (type === 'branch') {
      if (toEntity === 'hq') throw new BadRequestException('Branch must return to Subcentre only');
      const branch = await this.prisma.branch.findFirst({ where: { id: user.branchIds[0], deletedAt: null } });
      if (!branch) throw new NotFoundException('Branch not found');
      data = { fromEntityType: 'branch', fromBranchId: branch.id, toEntityType: 'subcentre', toSubcentreId: branch.subCentreId, createdByUserId: user.id, remarks: body.remarks ?? null };
    } else {
      if (toEntity === 'subcentre') {
        if (!toSub) throw new BadRequestException('toSubcentreId required when returning to subcentre');
        toSubPk = await resolvePk(this.prisma, 'subCentre', toSub, 'Sub-centre not found');
      } else {
        toEntity = 'hq';
      }
      data = {
        fromEntityType: 'subcentre',
        fromSubcentreId: user.subcentreIds[0],
        toEntityType: toEntity,
        toSubcentreId: toEntity === 'subcentre' ? toSubPk : null,
        createdByUserId: user.id,
        remarks: body.remarks ?? null,
      };
    }

    const items: { productId: number; quantity: number }[] = [];
    for (const it of body.items) {
      const productId = Number(it.productId ?? it.product_id);
      const quantity = Number(it.quantity ?? 0);
      if (!productId || quantity < 1) throw new BadRequestException('Each item must have productId and quantity >= 1');
      if (!(await this.prisma.product.findUnique({ where: { id: productId } }))) throw new NotFoundException(`Product id ${productId} not found`);
      items.push({ productId, quantity });
    }

    const now = new Date();
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const prefix = `STR${String(now.getUTCFullYear()).slice(2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
    const count = await this.prisma.stockReturnRequest.count({ where: { createdAt: { gte: dayStart } } });
    const created = await this.prisma.stockReturnRequest.create({
      data: { ...data, status: 'pending_ack', reference: now.toISOString().replace(/\D/g, '').slice(0, 14), invoiceNum: `${prefix}${count + 1}`, items: { create: items } },
      include: { items: true },
    });
    return this.format(created);
  }

  @Get('stock-in-by-product')
  @RequirePermission('stock_return:read')
  async stockInByProduct(@CurrentUser() user: AuthUser) {
    return this.returnable(user);
  }

  @Get('stock-summary')
  @RequirePermission('stock_return:read')
  async summary(@CurrentUser() user: AuthUser, @Query() q: any) {
    let et = String(q.entity_type ?? '').trim().toLowerCase();
    if (!['branch', 'subcentre', 'hq'].includes(et)) throw new BadRequestException('entity_type must be branch, subcentre, or hq');

    let branchId = await resolvePkOptional(this.prisma, 'branch', q.branch_id);
    let subcentreId = await resolvePkOptional(this.prisma, 'subCentre', q.subcentre_id);
    const productId = await resolvePkOptional(this.prisma, 'product', q.product_id);

    const mine = entityType(user);
    let branchIds: number[] | null = null;
    let subIds: number[] | null = null;
    if (mine === 'branch') {
      if (branchId != null && !user.branchIds.includes(branchId)) return [];
      branchIds = branchId != null ? [branchId] : user.branchIds;
      subcentreId = null;
      et = 'branch';
    } else if (mine === 'subcentre') {
      if (subcentreId != null && !user.subcentreIds.includes(subcentreId)) return [];
      subIds = subcentreId != null ? [subcentreId] : user.subcentreIds;
      branchId = null;
      et = 'subcentre';
    }

    const pFilter = productId != null ? Prisma.sql`AND ri.product_id = ${productId}` : Prisma.empty;
    const sFilter = productId != null ? Prisma.sql`AND si.product_id = ${productId}` : Prisma.empty;
    type Row = { product_id: number; qty: bigint; amt: number | null };
    const agg = async (q: Prisma.Sql) => {
      const out: Record<number, { qty: number; amt: number }> = {};
      for (const r of await this.prisma.$queryRaw<Row[]>(q)) out[r.product_id] = { qty: Number(r.qty), amt: Number(r.amt ?? 0) };
      return out;
    };
    // Requisition lines, valued at the line price, else the catalogue price.
    const reqAgg = (cond: Prisma.Sql) =>
      agg(Prisma.sql`
        SELECT ri.product_id, SUM(ri.quantity) AS qty, SUM(ri.quantity * COALESCE(ri.unit_price, p.inr, p.price, 0)) AS amt
        FROM requisition_items ri
        JOIN requisitions r ON r.id = ri.requisition_id
        JOIN products p ON p.id = ri.product_id
        WHERE r.status = 'completed' AND ${cond} ${pFilter}
        GROUP BY ri.product_id`);
    const retAgg = (cond: Prisma.Sql) =>
      agg(Prisma.sql`
        SELECT si.product_id, SUM(si.quantity) AS qty, SUM(si.quantity * COALESCE(p.inr, p.price, 0)) AS amt
        FROM stock_return_request_items si
        JOIN stock_return_requests s ON s.id = si.stock_return_request_id
        JOIN products p ON p.id = si.product_id
        WHERE s.status = 'acknowledged' AND ${cond} ${sFilter}
        GROUP BY si.product_id`);

    let stockIn: Awaited<ReturnType<typeof reqAgg>> = {};
    let sale: typeof stockIn = {};
    let back: typeof stockIn = {};
    let out: typeof stockIn = {};

    if (et === 'branch') {
      const ids = branchIds ?? (await this.prisma.branch.findMany({ where: { deletedAt: null }, select: { id: true } })).map((b) => b.id);
      if (branchIds == null && branchId != null) ids.splice(0, ids.length, branchId);
      if (!ids.length) return [];
      stockIn = await reqAgg(Prisma.sql`r.from_branch_id IN (${Prisma.join(ids)})`);
      back = await retAgg(Prisma.sql`s.from_branch_id IN (${Prisma.join(ids)})`);
    } else if (et === 'subcentre') {
      let ids = subIds ?? (subcentreId != null ? [subcentreId] : (await this.prisma.subCentre.findMany({ select: { id: true } })).map((s) => s.id));
      if (!ids.length) return [];
      stockIn = await reqAgg(Prisma.sql`r.from_subcentre_id IN (${Prisma.join(ids)}) AND r.to_entity_type = 'hq'`);
      back = await retAgg(Prisma.sql`s.to_entity_type = 'subcentre' AND s.to_subcentre_id IN (${Prisma.join(ids)})`);
      out = await retAgg(Prisma.sql`s.from_subcentre_id IN (${Prisma.join(ids)})`);
      sale = await reqAgg(Prisma.sql`r.to_entity_type = 'subcentre' AND r.to_subcentre_id IN (${Prisma.join(ids)})`);
    } else {
      stockIn = await reqAgg(Prisma.sql`r.from_entity_type = 'vendor' AND r.to_entity_type = 'hq'`);
      back = await retAgg(Prisma.sql`s.to_entity_type = 'hq'`);
      let who = Prisma.sql`(r.from_entity_type IN ('subcentre','branch'))`;
      if (subcentreId != null && branchId != null) who = Prisma.sql`((r.from_entity_type = 'subcentre' AND r.from_subcentre_id = ${subcentreId}) OR (r.from_entity_type = 'branch' AND r.from_branch_id = ${branchId}))`;
      else if (subcentreId != null) who = Prisma.sql`(r.from_entity_type = 'subcentre' AND r.from_subcentre_id = ${subcentreId})`;
      else if (branchId != null) who = Prisma.sql`(r.from_entity_type = 'branch' AND r.from_branch_id = ${branchId})`;
      sale = await reqAgg(Prisma.sql`r.to_entity_type = 'hq' AND ${who}`);
    }

    const pids = productId != null ? [productId] : [...new Set([...Object.keys(stockIn), ...Object.keys(sale), ...Object.keys(back), ...Object.keys(out)].map(Number))].sort((a, b) => a - b);
    if (!pids.length) return [];
    const products = new Map((await this.prisma.product.findMany({ where: { id: { in: pids } } })).map((p) => [p.id, p]));

    return pids.map((pid) => {
      const inQ = stockIn[pid]?.qty ?? 0;
      const saleQ = sale[pid]?.qty ?? 0;
      const retQ = back[pid]?.qty ?? 0;
      const outQ = out[pid]?.qty ?? 0;
      const p = products.get(pid);
      let avail: number;
      if (et === 'hq') avail = inQ - saleQ + retQ;
      else if (et === 'subcentre') avail = inQ - saleQ - outQ + retQ;
      else avail = inQ - retQ;
      avail = Math.max(0, avail);
      const unit = Number(p?.inr ?? p?.price ?? 0);
      return {
        product_id: pid,
        product_code: p?.code ?? '',
        product_name: p?.name ?? '',
        stock_in_qty: inQ,
        stock_in_amount: stockIn[pid]?.amt ?? 0,
        sale_qty: et === 'branch' ? 0 : saleQ,
        sale_amount: et === 'branch' ? 0 : (sale[pid]?.amt ?? 0),
        stock_return_qty: retQ,
        stock_return_amount: back[pid]?.amt ?? 0,
        available_qty: avail,
        available_amount: avail * unit,
      };
    });
  }

  @Get()
  @RequirePermission('stock_return:read')
  async list(@CurrentUser() user: AuthUser, @Query() q: any) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const and: Prisma.StockReturnRequestWhereInput[] = [];

    if (!isHq(user)) {
      const visible: Prisma.StockReturnRequestWhereInput[] = [{ createdByUserId: user.id }];
      if (user.branchIds.length) {
        visible.push({ fromEntityType: 'branch', fromBranchId: { in: user.branchIds } });
        const parents = await this.prisma.branch.findMany({ where: { id: { in: user.branchIds } }, select: { subCentreId: true } });
        for (const p of parents) if (p.subCentreId != null) visible.push({ toEntityType: 'subcentre', toSubcentreId: p.subCentreId });
      }
      if (user.subcentreIds.length) {
        visible.push({ fromEntityType: 'subcentre', fromSubcentreId: { in: user.subcentreIds } });
        visible.push({ toEntityType: 'subcentre', toSubcentreId: { in: user.subcentreIds } });
      }
      and.push({ OR: visible });
    }
    const fromBranchId = await resolvePkOptional(this.prisma, 'branch', q.from_branch_id);
    const fromSubcentreId = await resolvePkOptional(this.prisma, 'subCentre', q.from_subcentre_id);
    const toSubcentreId = await resolvePkOptional(this.prisma, 'subCentre', q.to_subcentre_id);
    if (fromBranchId != null) and.push({ fromBranchId });
    if (fromSubcentreId != null) and.push({ fromSubcentreId });
    if (toSubcentreId != null) and.push({ toSubcentreId });
    if (q.from_entity_type) and.push({ fromEntityType: String(q.from_entity_type).trim().toLowerCase() });
    if (q.to_entity_type) and.push({ toEntityType: String(q.to_entity_type).trim().toLowerCase() });
    if (q.status) and.push({ status: String(q.status) });
    if (q.search?.trim()) {
      const s = { contains: q.search.trim(), mode: 'insensitive' as const };
      and.push({ OR: [{ reference: s }, { invoiceNum: s }] });
    }
    const where: Prisma.StockReturnRequestWhereInput = and.length ? { AND: and } : {};
    const [rows, total] = await Promise.all([
      this.prisma.stockReturnRequest.findMany({ where, include: { items: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.stockReturnRequest.count({ where }),
    ]);
    return { items: await Promise.all(rows.map((r) => this.format(r))), total, page, total_pages: Math.ceil(total / limit), page_size: limit };
  }

  @Get(':id')
  @RequirePermission('stock_return:read')
  async get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const r = await this.load(await this.pk(id));
    if (!canSee(user, r)) throw new ForbiddenException('You can only view stock returns for your entity');
    return this.format(r);
  }

  @Post(':id/acknowledge')
  @HttpCode(200)
  @RequirePermission('stock_return:write')
  async acknowledge(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const pk = await this.pk(id);
    const r = await this.load(pk);
    if (r.status !== 'pending_ack') throw new BadRequestException(`Only pending_ack requests can be acknowledged (current: ${r.status})`);
    if (!isRecipient(user, r)) throw new ForbiddenException('Only the recipient entity can acknowledge this stock return');
    await this.prisma.stockReturnRequest.update({ where: { id: pk }, data: { status: 'acknowledged', acknowledgedAt: new Date(), acknowledgedByUserId: user.id } });
    return this.format(await this.load(pk));
  }
}
