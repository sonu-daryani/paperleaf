import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException, Param, Post, Put, Query } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { resolvePk } from '../../common/resolve';
import { paginated, toPublic as publicRow } from '../../common/serialize';
import { CurrentUser, RequirePermission } from '../../auth/auth.guard';
import { AuthUser } from '../../auth/auth.types';

const FIELDS = ['code', 'name', 'contactPerson', 'phone', 'email', 'address', 'remarks', 'status'];
const snakeToCamel = (k: string) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

// The UI keys vendors by their numeric id, unlike the other entities that use the public UUID.
const toPublic = (row: any) => ({ ...publicRow(row), id: row.id });

function requireHq(user: AuthUser) {
  if (user.branchIds.length || user.subcentreIds.length) throw new ForbiddenException('Only HQ can manage vendors');
}

@Controller('vendors')
export class VendorsController {
  constructor(private readonly prisma: PrismaService) {}

  private pk(id: string) {
    return resolvePk(this.prisma, 'vendor', id, 'Vendor not found');
  }

  private data(raw: any, partial: boolean) {
    const data: any = {};
    for (const [k, v] of Object.entries(raw ?? {})) {
      const key = snakeToCamel(k);
      if (FIELDS.includes(key) && v !== undefined && (!partial || v !== null)) data[key] = v;
    }
    return data;
  }

  @Get()
  @RequirePermission('vendor:read')
  async list(@CurrentUser() user: AuthUser, @Query() q: any) {
    requireHq(user);
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const where: any = { deletedAt: null };
    if (q.status) where.status = q.status;
    if (q.search) {
      const s = { contains: String(q.search), mode: 'insensitive' };
      where.OR = [{ name: s }, { code: s }, { contactPerson: s }, { email: s }, { phone: s }];
    }
    const [rows, total] = await Promise.all([
      this.prisma.vendor.findMany({ where, orderBy: { name: 'asc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.vendor.count({ where }),
    ]);
    return paginated(rows.map((r) => toPublic(r)), total, page, limit);
  }

  @Get('list-all')
  @RequirePermission('vendor:read')
  async listAll(@CurrentUser() user: AuthUser) {
    requireHq(user);
    const rows = await this.prisma.vendor.findMany({ where: { deletedAt: null, status: 'active' }, orderBy: { name: 'asc' } });
    return rows.map((r) => toPublic(r));
  }

  @Get(':id')
  @RequirePermission('vendor:read')
  async get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    requireHq(user);
    const row = await this.prisma.vendor.findFirst({ where: { id: await this.pk(id), deletedAt: null } });
    if (!row) throw new NotFoundException('Vendor not found');
    return toPublic(row);
  }

  @Post()
  @HttpCode(201)
  @RequirePermission('vendor:write')
  async create(@CurrentUser() user: AuthUser, @Body() body: any) {
    requireHq(user);
    const data = this.data(body, false);
    if (!data.name || !String(data.name).trim()) throw new BadRequestException('Vendor name is required');
    return toPublic(await this.prisma.vendor.create({ data }));
  }

  @Put(':id')
  @RequirePermission('vendor:write')
  async update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: any) {
    requireHq(user);
    const pk = await this.pk(id);
    if (!(await this.prisma.vendor.findFirst({ where: { id: pk, deletedAt: null } }))) throw new NotFoundException('Vendor not found');
    const data = this.data(body, true);
    if (!Object.keys(data).length) throw new BadRequestException('No data provided for update');
    return toPublic(await this.prisma.vendor.update({ where: { id: pk }, data }));
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermission('vendor:delete')
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    requireHq(user);
    const pk = await this.pk(id);
    if (!(await this.prisma.vendor.findFirst({ where: { id: pk, deletedAt: null } }))) throw new NotFoundException('Vendor not found');
    await this.prisma.vendor.update({ where: { id: pk }, data: { deletedAt: new Date() } });
  }
}
