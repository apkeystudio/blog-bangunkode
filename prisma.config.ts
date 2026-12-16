import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Use a harmless local fallback for client generation. Migrations still
    // require the real DATABASE_URL to be set in the environment.
    url: process.env.DATABASE_URL ?? 'postgresql://local:local@localhost:5432/ruang_cerita?schema=public',
  },
});
