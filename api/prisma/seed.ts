import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import seed from './seed-data.json';
import catalog from './catalog.json';

const prisma = new PrismaClient();
const slug = (s: string) => s.toLowerCase().replace(/\s+/g, '-');

async function main() {
  console.log('Seeding permissions and roles');
  for (const p of seed.permissions) {
    await prisma.permission.upsert({ where: { name: p.name }, update: {}, create: p });
  }
  for (const r of seed.roles) {
    await prisma.role.upsert({ where: { name: r.name }, update: {}, create: r });
  }

  const grant = async (roleName: string, permNames?: string[]) => {
    const role = await prisma.role.findUniqueOrThrow({ where: { name: roleName } });
    const perms = await prisma.permission.findMany({ where: permNames ? { name: { in: permNames } } : {} });
    await prisma.rolePermission.createMany({
      data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })),
      skipDuplicates: true,
    });
    return perms.length;
  };
  console.log(`superadmin: ${await grant('superadmin')} permissions`);
  console.log(`user: ${await grant('user', seed.userPermissions)} permissions`);

  console.log('Seeding locations');
  for (const [countryName, info] of Object.entries(seed.locations as Record<string, any>)) {
    const country = await prisma.country.upsert({
      where: { name: countryName },
      update: {},
      create: { name: countryName, currency: info.currency, slug: slug(countryName) },
    });
    for (const [stateName, districts] of Object.entries(info.states as Record<string, string[]>)) {
      const state = await prisma.state.upsert({
        where: { countryId_name: { countryId: country.id, name: stateName } },
        update: {},
        create: { countryId: country.id, name: stateName, slug: slug(stateName) },
      });
      for (const d of districts) {
        await prisma.district.upsert({
          where: { stateId_name: { stateId: state.id, name: d } },
          update: {},
          create: { stateId: state.id, name: d, slug: slug(d) },
        });
      }
    }
  }

  const email = process.env.SEED_ADMIN_EMAIL || 'admin@paperleaf.test';
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) throw new Error('Set SEED_ADMIN_PASSWORD before seeding');
  console.log(`Admin user ${email}`);
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, hashedPassword: await bcrypt.hash(password, 12), firstName: 'Admin', lastName: 'User' },
  });
  const superadmin = await prisma.role.findUniqueOrThrow({ where: { name: 'superadmin' } });
  await prisma.userRole.createMany({ data: [{ userId: admin.id, roleId: superadmin.id }], skipDuplicates: true });

  console.log('Seeding catalogue');
  const cats: Record<string, number> = {};
  for (const c of catalog.categories) {
    const row = await prisma.category.upsert({
      where: { code: c.code },
      update: {},
      create: { code: c.code, name: c.name, image: c.image },
    });
    cats[c.code] = row.id;
  }
  for (const [catCode, products] of Object.entries(catalog.products as Record<string, any[]>)) {
    for (const p of products) {
      await prisma.product.upsert({
        where: { code: p.code },
        update: {},
        create: { categoryId: cats[catCode], code: p.code, name: p.name, price: p.price, inr: p.inr, usd: p.usd, gbp: p.gbp, image: p.image },
      });
    }
  }

  if (process.env.SEED_DEMO === 'true') await seedDemo();
  console.log('Done');
}

// Demo accounts and sample data so each role can be tried. The password is public on purpose.
async function seedDemo() {
  console.log('Seeding demo accounts');
  const password = process.env.SEED_DEMO_PASSWORD || 'Demo@1234';
  const hashed = await bcrypt.hash(password, 12);

  const state = await prisma.state.findFirstOrThrow({ where: { name: 'Delhi' } });
  const zone = (await prisma.zone.findFirst({ where: { stateId: state.id, code: 'Z-NORTH' } })) ?? (await prisma.zone.create({ data: { name: 'North zone', code: 'Z-NORTH', stateId: state.id } }));
  const sub = (await prisma.subCentre.findFirst({ where: { zoneId: zone.id, code: 'SC-DEL' } })) ?? (await prisma.subCentre.create({ data: { name: 'Delhi sub-centre', code: 'SC-DEL', zoneId: zone.id } }));
  const branch = (await prisma.branch.findFirst({ where: { subCentreId: sub.id, code: 'BR-SKT' } })) ?? (await prisma.branch.create({ data: { name: 'Saket branch', code: 'BR-SKT', subCentreId: sub.id } }));
  const vendor = (await prisma.vendor.findFirst({ where: { code: 'V-ACME' } })) ?? (await prisma.vendor.create({ data: { name: 'Acme Print', code: 'V-ACME' } }));

  const roles = {
    superadmin: await prisma.role.findUniqueOrThrow({ where: { name: 'superadmin' } }),
    user: await prisma.role.findUniqueOrThrow({ where: { name: 'user' } }),
  };
  const accounts = [
    { email: 'demo.admin@paperleaf.test', first: 'Demo', last: 'Superadmin', role: roles.superadmin, branchId: null as number | null, subId: null as number | null },
    { email: 'demo.hq@paperleaf.test', first: 'Demo', last: 'HQ', role: roles.user, branchId: null, subId: null },
    { email: 'demo.subcentre@paperleaf.test', first: 'Demo', last: 'Subcentre', role: roles.user, branchId: null, subId: sub.id },
    { email: 'demo.branch@paperleaf.test', first: 'Demo', last: 'Branch', role: roles.user, branchId: branch.id, subId: null },
  ];
  const ids: Record<string, number> = {};
  for (const a of accounts) {
    const u = await prisma.user.upsert({
      where: { email: a.email },
      update: { hashedPassword: hashed },
      create: { email: a.email, hashedPassword: hashed, firstName: a.first, lastName: a.last, branchId: a.branchId, subCentreId: a.subId },
    });
    ids[a.email] = u.id;
    await prisma.userRole.createMany({ data: [{ userId: u.id, roleId: a.role.id }], skipDuplicates: true });
    if (a.branchId) await prisma.userBranchAssignment.createMany({ data: [{ userId: u.id, branchId: a.branchId }], skipDuplicates: true });
    if (a.subId) await prisma.userSubCentreAssignment.createMany({ data: [{ userId: u.id, subCentreId: a.subId }], skipDuplicates: true });
  }

  if ((await prisma.requisition.count()) === 0) {
    const products = await prisma.product.findMany({ orderBy: { id: 'asc' }, take: 6 });
    const hq = ids['demo.hq@paperleaf.test'];
    const lines = (qty: number) => products.map((p) => ({ productId: p.id, quantity: qty, unitPrice: p.inr ?? 0 }));
    const now = new Date();
    // HQ stock in from the vendor, so there is stock to hand out.
    await prisma.requisition.create({
      data: { fromEntityType: 'vendor', fromVendorId: vendor.id, toEntityType: 'hq', createdByUserId: hq, status: 'completed', reference: 'DEMO-STOCKIN', invoiceNum: 'PLDEMO1', invoiceDate: now, receivedAckAt: now, receivedAckByUserId: hq, items: { create: lines(100) } },
    });
    // A sub-centre request waiting for HQ to acknowledge.
    await prisma.requisition.create({
      data: { fromEntityType: 'subcentre', fromSubcentreId: sub.id, toEntityType: 'hq', createdByUserId: ids['demo.subcentre@paperleaf.test'], status: 'pending_ack_request_to', reference: 'DEMO-SC-REQ', invoiceNum: 'PLDEMO2', invoiceDate: now, items: { create: lines(20) } },
    });
  }
  await seedHistory({ vendorId: vendor.id, subId: sub.id, branchId: branch.id, hq: ids['demo.hq@paperleaf.test'], sc: ids['demo.subcentre@paperleaf.test'], br: ids['demo.branch@paperleaf.test'] });
}

// About 90 days of requisitions and payments so the dashboard charts have something to show.
async function seedHistory(c: { vendorId: number; subId: number; branchId: number; hq: number; sc: number; br: number }) {
  if (await prisma.requisition.findFirst({ where: { reference: { startsWith: 'DEMO-HIST' } } })) return;
  console.log('Seeding demo history');
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const products = await prisma.product.findMany({ orderBy: { id: 'asc' } });
  const DAY = 86_400_000;
  const now = Date.now();

  const lines = () => {
    const picked = [...products].sort(() => rnd() - 0.5).slice(0, int(2, 4));
    return picked.map((p) => ({ productId: p.id, quantity: int(5, 30), unitPrice: p.inr ?? 0 }));
  };

  await prisma.requisition.create({
    data: {
      fromEntityType: 'vendor', fromVendorId: c.vendorId, toEntityType: 'hq', createdByUserId: c.hq, status: 'completed',
      reference: 'DEMO-HIST-STOCK', invoiceNum: 'PLH-STOCK', invoiceDate: new Date(now - 130 * DAY), createdAt: new Date(now - 130 * DAY),
      receivedAckAt: new Date(now - 129 * DAY), receivedAckByUserId: c.hq,
      items: { create: products.map((p) => ({ productId: p.id, quantity: 600, unitPrice: p.inr ?? 0 })) },
    },
  });

  const mid = ['pending_ack_request_to', 'in_progress', 'dispatch', 'in_transit', 'pending_ack_receive'];
  for (let i = 0; i < 95; i++) {
    const age = Math.floor(Math.pow(rnd(), 0.8) * 90);
    const created = new Date(now - age * DAY - int(0, 20) * 3_600_000);
    const fromBranch = rnd() < 0.6;
    const recent = age < 8;
    const status = recent && rnd() < 0.7 ? mid[int(0, mid.length - 1)] : rnd() < 0.08 ? 'pending_ack_request_to' : 'completed';
    const done = status === 'completed';
    const took = int(20, 96) * 3_600_000;
    const ackAt = new Date(created.getTime() + int(2, 10) * 3_600_000);
    await prisma.requisition.create({
      data: {
        fromEntityType: fromBranch ? 'branch' : 'subcentre',
        fromBranchId: fromBranch ? c.branchId : null,
        fromSubcentreId: fromBranch ? null : c.subId,
        toEntityType: fromBranch ? 'subcentre' : 'hq',
        toSubcentreId: fromBranch ? c.subId : null,
        createdByUserId: fromBranch ? c.br : c.sc,
        status,
        reference: `DEMO-HIST-${i}`,
        invoiceNum: `PLH${String(i).padStart(3, '0')}`,
        invoiceDate: created,
        createdAt: created,
        acknowledgedAt: status === 'pending_ack_request_to' ? null : ackAt,
        acknowledgedByUserId: status === 'pending_ack_request_to' ? null : c.hq,
        receivedAckAt: done ? new Date(created.getTime() + took) : null,
        receivedAckByUserId: done ? (fromBranch ? c.br : c.sc) : null,
        items: { create: lines() },
      },
    });
  }

  for (let i = 0; i < 40; i++) {
    const age = int(0, 88);
    const fromBranch = rnd() < 0.4;
    const paid = age > 6 && rnd() < 0.8;
    await prisma.paymentLedgerEntry.create({
      data: {
        entityType: fromBranch ? 'branch' : 'subcentre',
        entityBranchId: fromBranch ? c.branchId : null,
        entitySubcentreId: fromBranch ? null : c.subId,
        amount: -int(20, 160) * 100,
        paymentType: 'payment_out',
        category: fromBranch ? 'publication_br_sc' : 'publication_sc_hq',
        toEntityType: fromBranch ? 'subcentre' : 'hq',
        toSubcentreId: fromBranch ? c.subId : null,
        ledgerDate: new Date(now - age * DAY),
        createdAt: new Date(now - age * DAY),
        createdByUserId: fromBranch ? c.br : c.sc,
        status: paid ? 'acknowledged' : 'pending_ack',
        acknowledgedAt: paid ? new Date(now - (age - 1) * DAY) : null,
        acknowledgedByUserId: paid ? c.hq : null,
        description: 'Demo payment',
      },
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
