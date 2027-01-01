import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import { randomBytes } from 'node:crypto';
import { hashPassword } from '../src/common/utils/password.js';
import { TABLE_COUNT, addOns, categories, staff, type SeedProduct } from './seed-data.js';

// Safe to re-run: it only adds what is missing and never overwrites existing rows.

dotenv.config({ quiet: true });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function seedStaff() {
  const password = process.env.SEED_PASSWORD ?? '';
  if (password.length < 8) {
    throw new Error('SEED_PASSWORD in .env must be 8 characters or more');
  }

  const passwordHash = await hashPassword(password);
  for (const user of staff) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: {},
      create: { ...user, passwordHash },
    });
  }
}

async function seedTables() {
  for (let number = 1; number <= TABLE_COUNT; number += 1) {
    await prisma.table.upsert({
      where: { number },
      update: {},
      create: { number, qrToken: randomBytes(16).toString('base64url') },
    });
  }
}

async function seedAddOns() {
  for (const addOn of addOns) {
    await prisma.addOn.upsert({ where: { name: addOn.name }, update: {}, create: addOn });
  }
}

async function seedProduct(categoryId: number, product: SeedProduct, sortOrder: number) {
  const existing = await prisma.product.findFirst({ where: { categoryId, name: product.name } });
  if (existing) return;

  await prisma.product.create({
    data: {
      categoryId,
      name: product.name,
      description: product.description,
      sortOrder,
      sizes: { create: product.sizes.map((size, index) => ({ ...size, sortOrder: index })) },
      addOns: { connect: product.addOns.map((name) => ({ name })) },
    },
  });
}

async function seedMenu() {
  for (const [categoryOrder, { name, products }] of categories.entries()) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name, sortOrder: categoryOrder },
    });
    for (const [productOrder, product] of products.entries()) {
      await seedProduct(category.id, product, productOrder);
    }
  }
}

try {
  await seedStaff();
  await seedTables();
  await seedAddOns();
  await seedMenu();
  console.log('Seed finished');
} catch (error) {
  console.error('Seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
