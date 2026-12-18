import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Post, Put, Query } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { config } from '../../common/config';
import { resolvePk } from '../../common/resolve';
import { paginated, toPublic } from '../../common/serialize';
import { RequirePermission } from '../../auth/auth.guard';

export function imageUrl(image?: string | null): string | null {
  const s = (image ?? '').trim();
  if (!s) return null;
  if (/^(https?:|data:)/.test(s)) return s;
  if (s.startsWith('/')) return s; // served by the frontend (covers) or same origin
  return config.apiBaseUrl ? `${config.apiBaseUrl}/${s.replace(/^\/+/, '')}` : null;
}

const PRICE_FIELDS = ['price', 'inr', 'usd', 'euro', 'cad', 'aud', 'nzd', 'sgd', 'aed', 'gbp'];

@Controller('catalogue')
export class CatalogueController {
  constructor(private readonly prisma: PrismaService) {}

  private category(row: any, withProducts = false) {
    const out = { ...toPublic({ ...row, products: undefined }), imageUrl: imageUrl(row.image) };
    if (withProducts && row.products) (out as any).products = row.products.map((p: any) => this.product(p, row.uuid));
    return out;
  }

  private product(row: any, categoryUuid?: string) {
    const { category, ...rest } = row;
    const out: any = toPublic(rest);
    out.integerId = row.id;
    out.category_id = categoryUuid ?? category?.uuid ?? out.category_id;
    out.imageUrl = imageUrl(row.image);
    if (category) out.category = this.category(category);
    return out;
  }

  // categories

  @Get('categories')
  @RequirePermission('category:read')
  async listCategories(@Query() q: any) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const where: any = { deletedAt: null };
    if (q.search) where.name = { contains: String(q.search), mode: 'insensitive' };
    const withProducts = q.include_products === 'true';
    const [rows, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        include: withProducts ? { products: { where: { deletedAt: null } } } : undefined,
        orderBy: { id: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.category.count({ where }),
    ]);
    return paginated(rows.map((r) => this.category(r, withProducts)), total, page, limit);
  }

  @Get('categories/:id')
  @RequirePermission('category:read')
  async getCategory(@Param('id') id: string) {
    const row = await this.prisma.category.findFirst({ where: { id: await resolvePk(this.prisma, 'category', id, 'Category not found'), deletedAt: null } });
    if (!row) throw new NotFoundException('Category not found');
    return this.category(row);
  }

  @Post('categories')
  @HttpCode(201)
  @RequirePermission('category:write')
  async createCategory(@Body() b: any) {
    if (!b?.name) throw new BadRequestException('name is required');
    if (b.code && (await this.prisma.category.findFirst({ where: { code: b.code, deletedAt: null } }))) {
      throw new BadRequestException('Category with this code already exists');
    }
    const row = await this.prisma.category.create({
      data: { code: b.code ?? null, name: b.name, image: b.image ?? null, status: b.status ?? 'active' },
    });
    return this.category(row);
  }

  @Put('categories/:id')
  @RequirePermission('category:write')
  async updateCategory(@Param('id') id: string, @Body() b: any) {
    const pk = await resolvePk(this.prisma, 'category', id, 'Category not found');
    const cur = await this.prisma.category.findFirst({ where: { id: pk, deletedAt: null } });
    if (!cur) throw new NotFoundException('Category not found');
    const data: any = {};
    for (const k of ['code', 'name', 'image', 'status']) if (b?.[k] !== undefined && b[k] !== null) data[k] = b[k];
    if (!Object.keys(data).length) throw new BadRequestException('No data provided for update');
    if (data.code && data.code !== cur.code && (await this.prisma.category.findFirst({ where: { code: data.code, deletedAt: null } }))) {
      throw new BadRequestException('Category with this code already exists');
    }
    return this.category(await this.prisma.category.update({ where: { id: pk }, data }));
  }

  @Delete('categories/:id')
  @HttpCode(204)
  @RequirePermission('category:delete')
  async deleteCategory(@Param('id') id: string) {
    const pk = await resolvePk(this.prisma, 'category', id, 'Category not found');
    if (!(await this.prisma.category.findFirst({ where: { id: pk, deletedAt: null } }))) throw new NotFoundException('Category not found');
    await this.prisma.category.update({ where: { id: pk }, data: { deletedAt: new Date() } });
  }

  // products

  @Get('products')
  @RequirePermission('product:read')
  async listProducts(@Query() q: any) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(1000, Math.max(1, Number(q.limit) || 20));
    const where: any = { deletedAt: null };
    if (q.category_id) where.categoryId = await resolvePk(this.prisma, 'category', q.category_id, 'Category not found');
    if (q.search) where.OR = [{ name: { contains: String(q.search), mode: 'insensitive' } }, { code: { contains: String(q.search), mode: 'insensitive' } }];
    const [rows, total] = await Promise.all([
      this.prisma.product.findMany({ where, include: { category: true }, orderBy: { id: 'asc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.product.count({ where }),
    ]);
    const base = paginated(rows.map((r) => this.product(r)), total, page, limit);
    return { ...base, skip: (page - 1) * limit, take: limit };
  }

  @Get('products/:id')
  @RequirePermission('product:read')
  async getProduct(@Param('id') id: string) {
    const row = await this.prisma.product.findFirst({
      where: { id: await resolvePk(this.prisma, 'product', id, 'Product not found'), deletedAt: null },
      include: { category: true },
    });
    if (!row) throw new NotFoundException('Product not found');
    return this.product(row);
  }

  private async productData(b: any, partial: boolean) {
    const data: any = {};
    for (const k of ['code', 'name', 'image', 'status']) if (b?.[k] !== undefined && (!partial || b[k] !== null)) data[k] = b[k];
    for (const k of PRICE_FIELDS) if (b?.[k] !== undefined && b[k] !== null) data[k] = b[k];
    if (b?.category_id) data.categoryId = await resolvePk(this.prisma, 'category', b.category_id, 'Category not found');
    return data;
  }

  @Post('products')
  @HttpCode(201)
  @RequirePermission('product:write')
  async createProduct(@Body() b: any) {
    const data = await this.productData(b, false);
    if (!data.name || !data.categoryId) throw new BadRequestException('name and category_id are required');
    if (data.code && (await this.prisma.product.findFirst({ where: { code: data.code, deletedAt: null } }))) {
      throw new BadRequestException('Product with this code already exists');
    }
    return this.product(await this.prisma.product.create({ data, include: { category: true } }));
  }

  @Put('products/:id')
  @RequirePermission('product:write')
  async updateProduct(@Param('id') id: string, @Body() b: any) {
    const pk = await resolvePk(this.prisma, 'product', id, 'Product not found');
    const cur = await this.prisma.product.findFirst({ where: { id: pk, deletedAt: null } });
    if (!cur) throw new NotFoundException('Product not found');
    const data = await this.productData(b, true);
    if (!Object.keys(data).length) throw new BadRequestException('No data provided for update');
    if (data.code && data.code !== cur.code && (await this.prisma.product.findFirst({ where: { code: data.code, deletedAt: null } }))) {
      throw new BadRequestException('Product with this code already exists');
    }
    return this.product(await this.prisma.product.update({ where: { id: pk }, data, include: { category: true } }));
  }

  @Delete('products/:id')
  @HttpCode(204)
  @RequirePermission('product:delete')
  async deleteProduct(@Param('id') id: string) {
    const pk = await resolvePk(this.prisma, 'product', id, 'Product not found');
    if (!(await this.prisma.product.findFirst({ where: { id: pk, deletedAt: null } }))) throw new NotFoundException('Product not found');
    await this.prisma.product.update({ where: { id: pk }, data: { deletedAt: new Date() } });
  }
}
