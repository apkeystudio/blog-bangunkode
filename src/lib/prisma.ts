import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL_POOLED || process.env.POSTGRES_URL || process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL_POOLED (atau DATABASE_URL) belum dikonfigurasi.');
}

type PrismaGlobal = typeof globalThis & {
  __ruangCeritaPool?: Pool;
  __ruangCeritaPrisma?: PrismaClient;
};

const globalForPrisma = globalThis as PrismaGlobal;
const pool = globalForPrisma.__ruangCeritaPool ?? new Pool({
  connectionString,
  max: 3,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
});
const adapter = new PrismaPg(pool);

export const prisma = globalForPrisma.__ruangCeritaPrisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__ruangCeritaPool = pool;
  globalForPrisma.__ruangCeritaPrisma = prisma;
}
