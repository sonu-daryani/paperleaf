import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { resolvePk } from '../../common/resolve';
import { paginated } from '../../common/serialize';
import { RequirePermission } from '../../auth/auth.guard';
import { formatUser } from '../../auth/auth.service';
import { UsersService, userFullInclude } from './users.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  private pk(id: string) {
    return resolvePk(this.prisma, 'user', id, 'User not found');
  }

  @Get()
  @RequirePermission('user:read')
  async list(@Query('page') p = '1', @Query('limit') l = '20') {
    const page = Math.max(1, Number(p) || 1);
    const limit = Math.min(100, Math.max(1, Number(l) || 20));
    const where = { deletedAt: null };
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({ where, include: userFullInclude, orderBy: { id: 'asc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.user.count({ where }),
    ]);
    return paginated(rows.map(formatUser), total, page, limit);
  }

  @Get(':id')
  @RequirePermission('user:read')
  async get(@Param('id') id: string) {
    return formatUser(await this.users.findOne(await this.pk(id)));
  }

  @Post()
  @HttpCode(201)
  @RequirePermission('user:create')
  async create(@Body() body: any) {
    return formatUser(await this.users.create(body));
  }

  @Put(':id')
  @RequirePermission('user:create')
  async update(@Param('id') id: string, @Body() body: any) {
    return formatUser(await this.users.update(await this.pk(id), body ?? {}));
  }

  @Put(':id/roles')
  @RequirePermission('user:manage_roles')
  async setRoles(@Param('id') id: string, @Body() roleNames: string[]) {
    return formatUser(await this.users.setRoles(await this.pk(id), roleNames));
  }

  @Delete(':id/roles')
  @RequirePermission('user:manage_roles')
  async removeRoles(@Param('id') id: string, @Body() roleNames: string[]) {
    return formatUser(await this.users.removeRoles(await this.pk(id), roleNames));
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermission('user:delete')
  async remove(@Param('id') id: string) {
    await this.users.remove(await this.pk(id));
  }
}
