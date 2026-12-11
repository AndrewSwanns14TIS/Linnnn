import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Конфигурация Prisma CLI для Prisma ORM 7.
// Начиная с v7 переменные окружения не загружаются автоматически — поэтому в начале импортируется dotenv.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.js",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
