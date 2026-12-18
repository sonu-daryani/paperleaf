import { NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from './prisma.service';

// Path/query values can be the integer pk or the public uuid.
export async function resolvePk(
  prisma: PrismaService,
  model: string,
  raw: string | number,
  notFound = 'Resource not found',
): Promise<number> {
  const s = String(raw ?? '').trim();
  if (!s) throw new BadRequestException('Missing id');
  if (/^\d+$/.test(s)) return Number(s);
  const row = await (prisma as any)[model].findUnique({ where: { uuid: s }, select: { id: true } });
  if (!row) throw new NotFoundException(notFound);
  return row.id;
}

export async function resolvePkOptional(prisma: PrismaService, model: string, raw?: string | number | null) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return null;
  return resolvePk(prisma, model, raw);
}

export const camel = (key: string) => key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
