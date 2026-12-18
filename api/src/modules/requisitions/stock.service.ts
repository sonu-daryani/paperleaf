import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma.service';

type Totals = Record<number, number>;

/**
 * Available stock per product for one entity: what it received (completed requisitions)
 * minus what it sent back (acknowledged stock returns).
 */
@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  private async sum(sql: Prisma.Sql): Promise<Totals> {
    const rows = await this.prisma.$queryRaw<{ product_id: number; total: bigint }[]>(sql);
    const out: Totals = {};
    for (const r of rows) out[r.product_id] = (out[r.product_id] ?? 0) + Number(r.total);
    return out;
  }

  private received(where: Prisma.Sql) {
    return this.sum(Prisma.sql`
      SELECT ri.product_id, SUM(ri.quantity) AS total
      FROM requisition_items ri JOIN requisitions r ON r.id = ri.requisition_id
      WHERE r.status = 'completed' AND ${where}
      GROUP BY ri.product_id`);
  }

  private returned(where: Prisma.Sql) {
    return this.sum(Prisma.sql`
      SELECT si.product_id, SUM(si.quantity) AS total
      FROM stock_return_request_items si JOIN stock_return_requests s ON s.id = si.stock_return_request_id
      WHERE s.status = 'acknowledged' AND ${where}
      GROUP BY si.product_id`);
  }

  async forEntity(opts: { subcentreId?: number | null; branchId?: number | null; forHq?: boolean }): Promise<Totals> {
    let received: Totals = {};
    let returned: Totals = {};

    if (opts.branchId != null) {
      received = await this.received(Prisma.sql`r.from_branch_id = ${opts.branchId}`);
      returned = await this.returned(Prisma.sql`s.from_branch_id = ${opts.branchId}`);
    } else if (opts.subcentreId != null) {
      const toSc = await this.received(Prisma.sql`r.to_entity_type = 'subcentre' AND r.to_subcentre_id = ${opts.subcentreId}`);
      const fromSc = await this.received(Prisma.sql`r.from_subcentre_id = ${opts.subcentreId} AND r.to_entity_type = 'hq'`);
      for (const [k, v] of [...Object.entries(toSc), ...Object.entries(fromSc)]) received[+k] = (received[+k] ?? 0) + v;
      returned = await this.returned(Prisma.sql`s.from_subcentre_id = ${opts.subcentreId}`);
    } else if (opts.forHq) {
      received = await this.received(Prisma.sql`r.from_entity_type = 'vendor' AND r.to_entity_type = 'hq'`);
      const back = await this.sum(Prisma.sql`
        SELECT si.product_id, SUM(si.quantity) AS total
        FROM stock_return_request_items si JOIN stock_return_requests s ON s.id = si.stock_return_request_id
        WHERE s.to_entity_type = 'hq' AND s.status = 'acknowledged'
        GROUP BY si.product_id`);
      for (const [k, v] of Object.entries(back)) received[+k] = (received[+k] ?? 0) + v;
    } else {
      return {};
    }

    const available: Totals = {};
    for (const [pid, qty] of Object.entries(received)) available[+pid] = Math.max(0, qty - (returned[+pid] ?? 0));
    return available;
  }
}
