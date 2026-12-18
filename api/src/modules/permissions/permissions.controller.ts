import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Post, Put, Query } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { resolvePk } from '../../common/resolve';
import { paginated, toPublic } from '../../common/serialize';
import { RequirePermission } from '../../auth/auth.guard';

@Controller('permissions')
export class PermissionsController {
  constructor(private readonly prisma: PrismaService) {}

  private pk(id: string) {
    return resolvePk(this.prisma, 'permission', id, 'Permission not found');
  }

  @Get()
  @RequirePermission('permission:read')
  async list(@Query('page') p = '1', @Query('limit') l = '20') {
    const page = Math.max(1, Number(p) || 1);
    const limit = Math.min(100, Math.max(1, Number(l) || 20));
    const where = { deletedAt: null };
    const [rows, total] = await Promise.all([
      this.prisma.permission.findMany({ where, orderBy: { id: 'asc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.permission.count({ where }),
    ]);
    return paginated(rows.map((r) => toPublic(r)), total, page, limit);
  }

  @Get('resources')
  @RequirePermission('permission:read')
  async resources() {
    const rows = await this.prisma.permission.findMany({ where: { deletedAt: null, resource: { not: null } } });
    const map = new Map<string, Set<string>>();
    for (const r of rows) {
      if (!r.resource || !r.action) continue;
      if (!map.has(r.resource)) map.set(r.resource, new Set());
      map.get(r.resource)!.add(r.action);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([resource, actions]) => ({ resource, actions: [...actions].sort() }));
  }

  @Get(':id')
  @RequirePermission('permission:read')
  async get(@Param('id') id: string) {
    const row = await this.prisma.permission.findFirst({ where: { id: await this.pk(id), deletedAt: null } });
    if (!row) throw new NotFoundException('Permission not found');
    return toPublic(row);
  }

  @Post()
  @HttpCode(201)
  @RequirePermission('permission:create')
  async create(@Body() body: any) {
    const name = String(body?.name ?? '').trim();
    if (!name) throw new BadRequestException('Permission name is required');
    if (await this.prisma.permission.findFirst({ where: { name } })) throw new BadRequestException(`Permission '${name}' already exists`);
    const row = await this.prisma.permission.create({
      data: { name, description: body.description ?? null, resource: body.resource ?? null, action: body.action ?? null },
    });
    return toPublic(row);
  }

  // The old API read these as query params; the UI sends a JSON body. Accept both.
  @Put(':id')
  @RequirePermission('permission:update')
  async update(@Param('id') id: string, @Body() body: any, @Query() query: any) {
    const pk = await this.pk(id);
    const current = await this.prisma.permission.findFirst({ where: { id: pk, deletedAt: null } });
    if (!current) throw new NotFoundException('Permission not found');
    const src = { ...query, ...(body ?? {}) };
    if (src.name && src.name !== current.name && (await this.prisma.permission.findFirst({ where: { name: src.name } }))) {
      throw new BadRequestException(`Permission '${src.name}' already exists`);
    }
    const row = await this.prisma.permission.update({
      where: { id: pk },
      data: { name: src.name ?? undefined, description: src.description ?? undefined, resource: src.resource ?? undefined, action: src.action ?? undefined },
    });
    return toPublic(row);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermission('permission:delete')
  async remove(@Param('id') id: string) {
    const pk = await this.pk(id);
    const current = await this.prisma.permission.findFirst({ where: { id: pk, deletedAt: null } });
    if (!current) throw new NotFoundException('Permission not found');
    await this.prisma.permission.update({ where: { id: pk }, data: { deletedAt: new Date() } });
  }
}
