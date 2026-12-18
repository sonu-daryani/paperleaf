import { BadRequestException, Body, Controller, ConflictException, ForbiddenException, Get, HttpCode, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';
import { resolvePk } from '../../common/resolve';
import { num } from '../../common/serialize';
import { CurrentUser, RequirePermission } from '../../auth/auth.guard';
import { AuthUser } from '../../auth/auth.types';
import { StockService } from './stock.service';

const withItems = { items: { include: { product: true } } };
const iso = (d?: Date | null) => (d ? d.toISOString() : null);

type Req = Prisma.RequisitionGetPayload<{ include: typeof withItems }>;

const entityType = (u: AuthUser) => (u.branchIds.length ? 'branch' : u.subcentreIds.length ? 'subcentre' : 'hq');
const isHq = (u: AuthUser) => !u.branchIds.length && !u.subcentreIds.length;

function isRecipient(u: AuthUser, r: Req) {
  if (r.toEntityType === 'subcentre' && r.toSubcentreId != null) return u.subcentreIds.includes(r.toSubcentreId);
  if (r.toEntityType === 'hq') return isHq(u);
  return false;
}

function isRequester(u: AuthUser, r: Req) {
  if (r.fromEntityType === 'vendor') return false;
  if (r.fromEntityType === 'branch' && r.fromBranchId != null) return u.branchIds.includes(r.fromBranchId);
  if (r.fromEntityType === 'subcentre' && r.fromSubcentreId != null) return u.subcentreIds.includes(r.fromSubcentreId);
  return false;
}

const canSee = (u: AuthUser, r: Req) => r.createdByUserId === u.id || isRequester(u, r) || isRecipient(u, r);

@Controller('requisitions')
export class RequisitionsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stock: StockService,
  ) {}

  private pk(id: string) {
    return resolvePk(this.prisma, 'requisition', id, 'Requisition not found');
  }

  private async load(id: number): Promise<Req> {
    const r = await this.prisma.requisition.findUnique({ where: { id }, include: withItems });
    if (!r) throw new NotFoundException('Requisition not found');
    return r;
  }

  private async format(r: Req) {
    const [fromBranch, fromSub, fromVendor, toSub] = await Promise.all([
      r.fromBranchId ? this.prisma.branch.findUnique({ where: { id: r.fromBranchId } }) : null,
      r.fromSubcentreId ? this.prisma.subCentre.findUnique({ where: { id: r.fromSubcentreId } }) : null,
      r.fromVendorId ? this.prisma.vendor.findUnique({ where: { id: r.fromVendorId } }) : null,
      r.toSubcentreId ? this.prisma.subCentre.findUnique({ where: { id: r.toSubcentreId } }) : null,
    ]);
    return {
      id: r.id,
      fromEntityType: r.fromEntityType,
      fromBranchId: r.fromBranchId,
      fromSubcentreId: r.fromSubcentreId,
      fromVendorId: r.fromVendorId,
      toEntityType: r.toEntityType,
      toSubcentreId: r.toSubcentreId,
      createdByUserId: r.createdByUserId,
      status: r.status,
      reference: r.reference,
      invoiceNum: r.invoiceNum,
      invoiceDate: iso(r.invoiceDate),
      remarks: r.remarks,
      adjustment: num(r.adjustment),
      createdAt: iso(r.createdAt),
      updatedAt: iso(r.updatedAt),
      acknowledgedAt: iso(r.acknowledgedAt),
      acknowledgedByUserId: r.acknowledgedByUserId,
      dispatchedAt: iso(r.dispatchedAt),
      inTransitAt: iso(r.inTransitAt),
      deliveredAt: iso(r.deliveredAt),
      receivedAckAt: iso(r.receivedAckAt),
      receivedAckByUserId: r.receivedAckByUserId,
      items: r.items.map((i) => ({
        id: i.id,
        requisitionId: i.requisitionId,
        productId: i.productId,
        quantity: i.quantity,
        unitPrice: num(i.unitPrice),
        createdAt: iso(i.createdAt),
      })),
      fromBranchCode: fromBranch?.code ?? null,
      fromBranchName: fromBranch?.name ?? null,
      fromBranchAddress: fromBranch?.address ?? null,
      fromBranchDeliveryAddress: fromBranch?.deliveryAddress ?? null,
      fromSubcentreCode: fromSub?.code ?? null,
      fromSubcentreName: fromSub?.name ?? null,
      fromSubcentreAddress: fromSub?.address ?? null,
      fromVendorCode: fromVendor?.code ?? null,
      fromVendorName: fromVendor?.name ?? null,
      toSubcentreCode: toSub?.code ?? null,
      toSubcentreName: toSub?.name ?? null,
      toSubcentreAddress: toSub?.address ?? null,
      toSubcentreDeliveryAddress: toSub?.deliveryAddress ?? null,
    };
  }

  private async itemRows(items: any[], strict: boolean) {
    const rows: { productId: number; quantity: number; unitPrice: Prisma.Decimal | number }[] = [];
    for (const it of items ?? []) {
      const productId = it.productId ?? it.product_id;
      const quantity = Number(it.quantity ?? 0);
      if (!productId || quantity < 1) {
        if (strict) throw new BadRequestException('Each item must have productId and quantity >= 1');
        continue;
      }
      const product = await this.prisma.product.findUnique({ where: { id: Number(productId) } });
      if (!product) throw new NotFoundException(`Product id ${productId} not found`);
      const price = it.unitPrice ?? it.unit_price;
      rows.push({ productId: product.id, quantity, unitPrice: price !== undefined && price !== null ? Number(price) : (product.inr ?? 0) });
    }
    return rows;
  }

  // Invoice numbers are PL + YYMMDD + a per-day counter; retry if two requests race to the same number.
  private async insert(data: Omit<Prisma.RequisitionUncheckedCreateInput, 'invoiceNum' | 'reference' | 'invoiceDate'>, items: any[]) {
    const now = new Date();
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const prefix = `PL${String(now.getUTCFullYear()).slice(2)}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
    const reference = now.toISOString().replace(/\D/g, '').slice(0, 14);

    for (let attempt = 0; attempt < 5; attempt++) {
      const count = await this.prisma.requisition.count({ where: { createdAt: { gte: dayStart } } });
      try {
        const created = await this.prisma.requisition.create({
          data: { ...data, reference, invoiceNum: `${prefix}${count + 1 + attempt}`, invoiceDate: dayStart, items: { create: items } },
          include: withItems,
        });
        return created;
      } catch (e: any) {
        if (e?.code !== 'P2002' || attempt === 4) {
          if (e?.code === 'P2002') throw new ConflictException('Could not generate unique invoice number; please try again');
          throw e;
        }
      }
    }
    throw new ConflictException('Could not generate unique invoice number; please try again');
  }

  @Post()
  @HttpCode(201)
  @RequirePermission('requisition:write', 'requisition:create')
  async create(@CurrentUser() user: AuthUser, @Body() body: any) {
    if (!body?.items?.length) throw new BadRequestException('At least one item is required');
    const type = entityType(user);
    const toTarget = (body.reqTo ?? body.toEntityType ?? 'subcentre').toString().trim().toLowerCase();
    let from: any = {};
    let to: any = {};

    const fromBranch = async (branchId: number) => {
      const branch = await this.prisma.branch.findFirst({ where: { id: branchId, deletedAt: null } });
      if (!branch) throw new NotFoundException('Branch not found');
      from = { fromEntityType: 'branch', fromBranchId: branch.id };
      to = toTarget === 'hq' ? { toEntityType: 'hq', toSubcentreId: null } : { toEntityType: 'subcentre', toSubcentreId: branch.subCentreId };
    };

    if (type === 'branch') {
      await fromBranch(user.branchIds[0]);
    } else if (type === 'subcentre') {
      from = { fromEntityType: 'subcentre', fromSubcentreId: user.subcentreIds[0] };
      to = { toEntityType: 'hq', toSubcentreId: null };
    } else {
      const onBehalf = String(body.onBehalfOf ?? body.on_behalf_of ?? '').trim().toLowerCase();
      const branchId = body.branchId ?? body.branch_id;
      const subcentreId = body.subcentreId ?? body.subcentre_id;
      const vendorId = body.vendorId ?? body.vendor_id;
      if (onBehalf === 'vendor') {
        if (!vendorId) throw new BadRequestException('vendorId is required when creating requisition from vendor (3rd party)');
        from = { fromEntityType: 'vendor', fromVendorId: await resolvePk(this.prisma, 'vendor', vendorId, 'Vendor not found') };
        to = { toEntityType: 'hq', toSubcentreId: null };
      } else if (onBehalf === 'branch') {
        if (!branchId) throw new BadRequestException('branchId is required when creating on behalf of branch');
        await fromBranch(await resolvePk(this.prisma, 'branch', branchId, 'Branch not found'));
      } else if (onBehalf === 'subcentre') {
        if (!subcentreId) throw new BadRequestException('subcentreId is required when creating on behalf of subcentre');
        from = { fromEntityType: 'subcentre', fromSubcentreId: await resolvePk(this.prisma, 'subCentre', subcentreId, 'Sub-centre not found') };
        to = { toEntityType: 'hq', toSubcentreId: null };
      } else {
        throw new BadRequestException("HQ must provide onBehalfOf ('branch', 'subcentre', or 'vendor') and corresponding branchId, subcentreId, or vendorId");
      }
    }

    const items = await this.itemRows(body.items, true);
    const created = await this.insert(
      { ...from, ...to, createdByUserId: user.id, status: 'pending_ack_request_to', remarks: body.remarks ?? null, adjustment: Number(body.adjustment ?? 0) || 0 },
      items,
    );
    return this.format(created);
  }

  @Post('direct-stock-in')
  @HttpCode(201)
  @RequirePermission('requisition:write', 'requisition:create')
  async directStockIn(@CurrentUser() user: AuthUser, @Body() body: any) {
    if (entityType(user) !== 'hq') throw new ForbiddenException('Direct stock in is only available for HQ users');
    const vendorId = body?.vendorId ?? body?.vendor_id;
    if (!vendorId) throw new BadRequestException('vendorId is required');
    const vendorPk = await resolvePk(this.prisma, 'vendor', vendorId, 'Vendor not found');
    if (!body?.items?.length) throw new BadRequestException('At least one item is required');
    const items = await this.itemRows(body.items, true);
    const created = await this.insert(
      {
        fromEntityType: 'vendor',
        fromVendorId: vendorPk,
        toEntityType: 'hq',
        createdByUserId: user.id,
        status: 'completed',
        remarks: body.remarks ?? null,
        adjustment: Number(body.adjustment ?? 0) || 0,
        receivedAckAt: new Date(),
        receivedAckByUserId: user.id,
      },
      items,
    );
    return this.format(created);
  }

  @Get()
  @RequirePermission('requisition:read')
  async list(@CurrentUser() user: AuthUser, @Query() q: any) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const and: Prisma.RequisitionWhereInput[] = [];

    if (!isHq(user)) {
      const visible: Prisma.RequisitionWhereInput[] = [{ createdByUserId: user.id }];
      if (user.branchIds.length) visible.push({ fromEntityType: 'branch', fromBranchId: { in: user.branchIds } });
      if (user.subcentreIds.length) {
        visible.push({ fromEntityType: 'subcentre', fromSubcentreId: { in: user.subcentreIds } });
        visible.push({ toEntityType: 'subcentre', toSubcentreId: { in: user.subcentreIds } });
      }
      and.push({ OR: visible });
    }
    const fk = async (key: string, model: string) => (q[key] ? resolvePk(this.prisma, model, q[key], `${model} not found`) : undefined);
    const fromBranchId = await fk('from_branch_id', 'branch');
    const fromSubcentreId = await fk('from_subcentre_id', 'subCentre');
    const toSubcentreId = await fk('to_subcentre_id', 'subCentre');
    if (fromBranchId) and.push({ fromBranchId });
    if (fromSubcentreId) and.push({ fromSubcentreId });
    if (toSubcentreId) and.push({ toSubcentreId });
    const fromVendorId = await fk('from_vendor_id', 'vendor');
    if (fromVendorId) and.push({ fromVendorId });
    if (q.from_entity_type) and.push({ fromEntityType: String(q.from_entity_type).trim().toLowerCase() });
    if (q.to_entity_type) and.push({ toEntityType: String(q.to_entity_type).trim().toLowerCase() });
    if (q.status) and.push({ status: String(q.status) });
    if (q.search?.trim()) {
      const s = { contains: q.search.trim(), mode: 'insensitive' as const };
      and.push({ OR: [{ reference: s }, { invoiceNum: s }] });
    }
    const where: Prisma.RequisitionWhereInput = and.length ? { AND: and } : {};
    const [rows, total] = await Promise.all([
      this.prisma.requisition.findMany({ where, include: withItems, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.requisition.count({ where }),
    ]);
    return { items: await Promise.all(rows.map((r) => this.format(r))), total, page, total_pages: Math.ceil(total / limit), page_size: limit };
  }

  @Get(':id')
  @RequirePermission('requisition:read')
  async get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const r = await this.load(await this.pk(id));
    if (!isHq(user) && !canSee(user, r)) throw new ForbiddenException('You can only view requisitions for your entity');
    return this.format(r);
  }

  @Patch(':id')
  @RequirePermission('requisition:write')
  async update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: any) {
    const pk = await this.pk(id);
    const r = await this.load(pk);
    if (!isRecipient(user, r)) throw new ForbiddenException('Only the recipient (Subcentre or HQ) can edit this requisition');
    if (r.status !== 'pending_ack_request_to') throw new BadRequestException(`Requisition can only be edited when pending acknowledge (current: ${r.status})`);

    const data: Prisma.RequisitionUpdateInput = {};
    if (body?.remarks !== undefined && body.remarks !== null) data.remarks = body.remarks;
    if (body?.adjustment !== undefined && body.adjustment !== null) data.adjustment = Number(body.adjustment);

    let items: Awaited<ReturnType<RequisitionsController['itemRows']>> | undefined;
    if (body?.items !== undefined && body.items !== null) {
      items = await this.itemRows(body.items, false);
      if (!items.length) throw new BadRequestException('At least one item with quantity >= 1 is required');
    }
    await this.prisma.$transaction(async (tx) => {
      if (items) {
        await tx.requisitionItem.deleteMany({ where: { requisitionId: pk } });
        await tx.requisitionItem.createMany({ data: items.map((i) => ({ ...i, requisitionId: pk })) });
      }
      await tx.requisition.update({ where: { id: pk }, data });
    });
    return this.format(await this.load(pk));
  }

  @Post(':id/submit')
  @HttpCode(200)
  @RequirePermission('requisition:write')
  async submit(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const pk = await this.pk(id);
    const r = await this.load(pk);
    if (r.status !== 'draft') throw new BadRequestException(`Only draft requisitions can be submitted (current: ${r.status})`);
    if (r.createdByUserId !== user.id) throw new ForbiddenException('Only the creator can submit the requisition');
    await this.prisma.requisition.update({ where: { id: pk }, data: { status: 'pending_ack_request_to' } });
    return this.format(await this.load(pk));
  }

  private async recipientStock(r: Req) {
    if (r.toEntityType === 'subcentre' && r.toSubcentreId != null) return this.stock.forEntity({ subcentreId: r.toSubcentreId });
    if (r.toEntityType === 'hq') return this.stock.forEntity({ forHq: true });
    return null;
  }

  private async assertStock(r: Req) {
    const available = await this.recipientStock(r);
    if (!available) return;
    const short = r.items
      .filter((i) => i.quantity >= 1 && i.quantity > (available[i.productId] ?? 0))
      .map((i) => ({ product_id: i.productId, product_name: i.product?.name ?? `Product #${i.productId}`, requested: i.quantity, available: available[i.productId] ?? 0 }));
    if (short.length) {
      throw new BadRequestException({
        message: {
          code: 'insufficient_stock',
          message: 'Insufficient stock to acknowledge. Edit the requisition to reduce quantities to available stock, then acknowledge.',
          insufficient_items: short,
        },
      });
    }
  }

  @Post(':id/acknowledge-request')
  @HttpCode(200)
  @RequirePermission('requisition:write')
  async acknowledgeRequest(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const pk = await this.pk(id);
    const r = await this.load(pk);
    if (r.status !== 'pending_ack_request_to') throw new BadRequestException(`Only pending_ack_request_to can be acknowledged (current: ${r.status})`);
    if (!isRecipient(user, r)) throw new ForbiddenException('Only the recipient (Subcentre or HQ) can acknowledge the request');
    await this.assertStock(r);
    await this.prisma.requisition.update({ where: { id: pk }, data: { acknowledgedAt: new Date(), acknowledgedByUserId: user.id, status: 'in_progress' } });
    return this.format(await this.load(pk));
  }

  @Get(':id/recipient-available-stock')
  @RequirePermission('requisition:read')
  async availableStock(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const r = await this.load(await this.pk(id));
    if (!isRecipient(user, r)) throw new ForbiddenException('Only the recipient can view available stock for this requisition');
    return (await this.recipientStock(r)) ?? {};
  }

  @Post(':id/mark-delivered')
  @HttpCode(200)
  @RequirePermission('requisition:write')
  async markDelivered(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const pk = await this.pk(id);
    const r = await this.load(pk);
    if (r.status !== 'pending_ack_request_to') throw new BadRequestException(`Only pending_ack_request_to can be marked delivered (current: ${r.status})`);
    if (!isRecipient(user, r)) throw new ForbiddenException('Only the recipient (Subcentre or HQ) can mark as delivered');
    await this.assertStock(r);
    const now = new Date();
    await this.prisma.requisition.update({
      where: { id: pk },
      data: { acknowledgedAt: now, acknowledgedByUserId: user.id, dispatchedAt: now, inTransitAt: now, deliveredAt: now, status: 'pending_ack_receive' },
    });
    return this.format(await this.load(pk));
  }

  @Patch(':id/status')
  @RequirePermission('requisition:write')
  async updateStatus(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: any) {
    const pk = await this.pk(id);
    const r = await this.load(pk);
    if (!isRecipient(user, r)) throw new ForbiddenException('Only the recipient can update dispatch/delivery status');
    const next = String(body?.status ?? '').trim().toLowerCase();
    const now = new Date();
    const step = (from: string, data: Prisma.RequisitionUpdateInput) => {
      if (r.status !== from) throw new BadRequestException(`Current status must be ${from} (got ${r.status})`);
      return data;
    };
    let data: Prisma.RequisitionUpdateInput;
    if (next === 'in_progress') throw new BadRequestException('Use acknowledge-request to move to in_progress');
    else if (next === 'dispatch') data = step('in_progress', { dispatchedAt: now, status: 'dispatch' });
    else if (next === 'in_transit') data = step('dispatch', { inTransitAt: now, status: 'in_transit' });
    else if (next === 'delivered') data = step('in_transit', { deliveredAt: now, status: 'pending_ack_receive' });
    else throw new BadRequestException('status must be one of: dispatch, in_transit, delivered');
    await this.prisma.requisition.update({ where: { id: pk }, data });
    return this.format(await this.load(pk));
  }

  @Post(':id/acknowledge-receive')
  @HttpCode(200)
  @RequirePermission('requisition:status-update')
  async acknowledgeReceive(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const pk = await this.pk(id);
    const r = await this.load(pk);
    if (!['delivered', 'pending_ack_receive'].includes(r.status)) throw new BadRequestException('Only delivered or pending_ack_receive can be acknowledged as received');
    if (!isRequester(user, r)) throw new ForbiddenException('Only the requester (Branch or Subcentre) can acknowledge receipt');
    await this.prisma.requisition.update({ where: { id: pk }, data: { receivedAckAt: new Date(), receivedAckByUserId: user.id, status: 'completed' } });
    return this.format(await this.load(pk));
  }
}
