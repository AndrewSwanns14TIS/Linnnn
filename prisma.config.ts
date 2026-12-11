import "dotenv/config";
import { defineConfig } from "prisma/config";

// Конфигурация Prisma CLI для Prisma ORM 7.
// Начиная с v7 переменные окружения не загружаются автоматически — поэтому в начале импортируется dotenv.
//
// ВАЖНО (официальная документация prisma-config-reference, раздел «Handling optional
// environment variables»): строгий env("DATABASE_URL") бросает ошибку при загрузке конфига,
// и тогда падают ВСЕ команды CLI, включая `prisma generate`, которому база вообще не нужна.
// Поэтому читаем переменную напрямую с запасным значением: `prisma generate` работает без .env,
// а `prisma migrate deploy` и `prisma db seed` требуют созданный .env (Windows: copy .env.example .env).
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
