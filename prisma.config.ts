import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

// .env перебивает системные переменные windows (v7 не грузит их сама)
dotenv.config({ override: true });

// конфиг prisma cli для orm 7:
// process.env вместо строгого env() — тогда `prisma generate` работает без .env,
// а migrate/seed требуют созданный .env (windows: copy .env.example .env).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.js",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
