import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Not Prisma's env() helper: it throws when the variable is missing, but
    // `prisma generate` runs on every install and does not need a database.
    url: process.env.DATABASE_URL ?? "",
  },
});
