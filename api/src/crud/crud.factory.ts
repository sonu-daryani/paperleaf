import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Type,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { camel, resolvePk } from '../common/resolve';
import { paginated, toPublic } from '../common/serialize';
import { RequirePermission } from '../auth/auth.guard';

export interface CrudConfig {
  prefix: string; // controller path, e.g. 'locations'
  route: string; // e.g. 'countries'
  model: string; // prisma delegate, e.g. 'country'
  label: string; // for messages
  permission: string; // 'country' -> country:read / :write / :delete
  fields: string[]; // writable snake_case body fields
  required?: string[];
  fks?: Record<string, string>; // body/query key -> prisma model (value is uuid or int)
  search?: string[];
  include?: any;
  softDelete?: boolean;
  /** Unique-together check; returns a prisma where or null when nothing to check. */
  duplicate?: (data: any) => { where: any; message: string } | null;
  parentKeys?: string[]; // fks that are required on create
  after?: (row: any) => any;
}

export function crudController(cfg: CrudConfig): Type<any> {
  const perm = cfg.permission;
  const notDeleted = cfg.softDelete === false ? {} : { deletedAt: null };

  @Controller(cfg.prefix)
  class GeneratedController {
    constructor(@Inject(PrismaService) readonly prisma: PrismaService) {}

    private get delegate(): any {
      return (this.prisma as any)[cfg.model];
    }

    private out(row: any) {
      const pub = toPublic(row);
      return cfg.after ? cfg.after(pub) : pub;
    }

    private pk(raw: string) {
      return resolvePk(this.prisma, cfg.model, raw, `${cfg.label} not found`);
    }

    private async body(raw: any, partial: boolean) {
      const data: Record<string, any> = {};
      for (const key of cfg.fields) {
        const v = raw?.[key] ?? raw?.[camel(key)];
        if (v !== undefined && (!partial || v !== null)) data[camel(key)] = v;
      }
      for (const [key, model] of Object.entries(cfg.fks ?? {})) {
        const v = raw?.[key] ?? raw?.[camel(key)];
        if (v === undefined || v === null || v === '') continue;
        data[camel(key)] = await resolvePk(this.prisma, model, v, `${model} not found`);
      }
      return data;
    }

    private async assertUnique(data: any, selfId?: number) {
      const dup = cfg.duplicate?.(data);
      if (!dup) return;
      const hit = await this.delegate.findFirst({
        where: { ...dup.where, ...notDeleted, ...(selfId ? { NOT: { id: selfId } } : {}) },
        select: { id: true },
      });
      if (hit) throw new BadRequestException(dup.message);
    }

    @Get(cfg.route)
    @RequirePermission(`${perm}:read`)
    async list(@Query() q: any) {
      const page = Math.max(1, Number(q.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
      const where: any = { ...notDeleted };
      for (const [key, model] of Object.entries(cfg.fks ?? {})) {
        if (q[key]) where[camel(key)] = await resolvePk(this.prisma, model, q[key], `${model} not found`);
      }
      if (q.search && cfg.search?.length) {
        where.OR = cfg.search.map((f) => ({ [f]: { contains: String(q.search), mode: 'insensitive' } }));
      }
      const [rows, total] = await Promise.all([
        this.delegate.findMany({ where, include: cfg.include, orderBy: { id: 'asc' }, skip: (page - 1) * limit, take: limit }),
        this.delegate.count({ where }),
      ]);
      return paginated(rows.map((r: any) => this.out(r)), total, page, limit);
    }

    @Get(`${cfg.route}/:id`)
    @RequirePermission(`${perm}:read`)
    async get(@Param('id') id: string) {
      const row = await this.delegate.findFirst({ where: { id: await this.pk(id), ...notDeleted }, include: cfg.include });
      if (!row) throw new NotFoundException(`${cfg.label} not found`);
      return this.out(row);
    }

    @Post(cfg.route)
    @HttpCode(201)
    @RequirePermission(`${perm}:write`)
    async create(@Body() raw: any) {
      const data = await this.body(raw, false);
      for (const key of cfg.required ?? []) {
        if (data[camel(key)] === undefined || data[camel(key)] === '') throw new BadRequestException(`${key} is required`);
      }
      await this.assertUnique(data);
      const row = await this.delegate.create({ data, include: cfg.include });
      return this.out(row);
    }

    @Put(`${cfg.route}/:id`)
    @RequirePermission(`${perm}:write`)
    async update(@Param('id') id: string, @Body() raw: any) {
      const pk = await this.pk(id);
      const existing = await this.delegate.findFirst({ where: { id: pk, ...notDeleted } });
      if (!existing) throw new NotFoundException(`${cfg.label} not found`);
      const data = await this.body(raw, true);
      if (!Object.keys(data).length) throw new BadRequestException('No data provided for update');
      await this.assertUnique({ ...existing, ...data }, pk);
      const row = await this.delegate.update({ where: { id: pk }, data, include: cfg.include });
      return this.out(row);
    }

    @Delete(`${cfg.route}/:id`)
    @HttpCode(204)
    @RequirePermission(`${perm}:delete`)
    async remove(@Param('id') id: string) {
      const pk = await this.pk(id);
      const existing = await this.delegate.findFirst({ where: { id: pk, ...notDeleted } });
      if (!existing) throw new NotFoundException(`${cfg.label} not found`);
      if (cfg.softDelete === false) await this.delegate.delete({ where: { id: pk } });
      else await this.delegate.update({ where: { id: pk }, data: { deletedAt: new Date() } });
    }
  }

  Object.defineProperty(GeneratedController, 'name', { value: `${cfg.model}Controller` });
  return GeneratedController;
}
