import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    // Fallback lets `prisma generate` run in CI without a DB; migrate/runtime use the real env.
    url:
      process.env.DATABASE_URL ??
      "postgresql://build:build@127.0.0.1:5432/build?schema=public",
  },
});
