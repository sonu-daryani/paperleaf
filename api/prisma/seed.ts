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
  console.log('Done');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
