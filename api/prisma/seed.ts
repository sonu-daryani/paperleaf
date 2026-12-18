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
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
