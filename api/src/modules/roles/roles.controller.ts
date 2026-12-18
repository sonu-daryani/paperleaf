import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Post, Put, Query } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { resolvePk } from '../../common/resolve';
import { paginated } from '../../common/serialize';
import { RequirePermission } from '../../auth/auth.guard';
import { formatRole } from '../../auth/auth.service';

const include = { rolePermissions: { include: { permission: true } } };

@Controller('roles')
export class RolesController {
  constructor(private readonly prisma: PrismaService) {}

  private pk(id: string) {
    return resolvePk(this.prisma, 'role', id, 'Role not found');
  }

  private async load(id: number) {
    const role = await this.prisma.role.findFirst({ where: { id, deletedAt: null }, include });
    if (!role) throw new NotFoundException('Role not found');
    return formatRole(role);
  }

  private async permissionIds(names: string[]) {
    const perms = await this.prisma.permission.findMany({ where: { name: { in: names }, deletedAt: null } });
    for (const n of names) if (!perms.find((p) => p.name === n)) throw new BadRequestException(`Permission '${n}' does not exist`);
    return perms.map((p) => p.id);
  }

  @Get()
  @RequirePermission('role:read')
  async list(@Query('page') p = '1', @Query('limit') l = '20') {
    const page = Math.max(1, Number(p) || 1);
    const limit = Math.min(100, Math.max(1, Number(l) || 20));
    const where = { deletedAt: null };
    const [rows, total] = await Promise.all([
      this.prisma.role.findMany({ where, include, orderBy: { id: 'asc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.role.count({ where }),
    ]);
    return paginated(rows.map(formatRole), total, page, limit);
  }

  @Get(':id')
  @RequirePermission('role:read')
  async get(@Param('id') id: string) {
    return this.load(await this.pk(id));
  }

  @Post()
  @HttpCode(201)
  @RequirePermission('role:create')
  async create(@Body() body: any) {
    const name = String(body?.name ?? '').trim();
    if (!name) throw new BadRequestException('Role name is required');
    if (await this.prisma.role.findFirst({ where: { name } })) throw new BadRequestException(`Role '${name}' already exists`);
    const permIds = await this.permissionIds(body.permission_names ?? []);
    const role = await this.prisma.role.create({
      data: { name, description: body.description ?? null, rolePermissions: { create: permIds.map((permissionId) => ({ permissionId })) } },
    });
    return this.load(role.id);
  }

  @Put(':id')
  @RequirePermission('role:update')
  async update(@Param('id') id: string, @Body() body: any) {
    const pk = await this.pk(id);
    const role = await this.prisma.role.findFirst({ where: { id: pk, deletedAt: null } });
    if (!role) throw new NotFoundException('Role not found');
    if (body?.name && body.name !== role.name && (await this.prisma.role.findFirst({ where: { name: body.name } }))) {
      throw new BadRequestException(`Role '${body.name}' already exists`);
    }
    await this.prisma.role.update({ where: { id: pk }, data: { name: body?.name ?? undefined, description: body?.description ?? undefined } });
    return this.load(pk);
  }

  @Put(':id/permissions')
  @RequirePermission('role:manage_permissions')
  async setPermissions(@Param('id') id: string, @Body() names: string[]) {
    const pk = await this.pk(id);
    await this.load(pk);
    const ids = await this.permissionIds(names);
    await this.prisma.rolePermission.deleteMany({ where: { roleId: pk } });
    await this.prisma.rolePermission.createMany({ data: ids.map((permissionId) => ({ roleId: pk, permissionId })) });
    return this.load(pk);
  }

  @Delete(':id/permissions')
  @RequirePermission('role:manage_permissions')
  async removePermissions(@Param('id') id: string, @Body() names: string[]) {
    const pk = await this.pk(id);
    await this.load(pk);
    const perms = await this.prisma.permission.findMany({ where: { name: { in: names } } });
    if (perms.length) await this.prisma.rolePermission.deleteMany({ where: { roleId: pk, permissionId: { in: perms.map((p) => p.id) } } });
    return this.load(pk);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermission('role:delete')
  async remove(@Param('id') id: string) {
    const pk = await this.pk(id);
    await this.load(pk);
    await this.prisma.role.update({ where: { id: pk }, data: { deletedAt: new Date() } });
  }
}
