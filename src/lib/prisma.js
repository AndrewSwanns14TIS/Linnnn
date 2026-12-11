import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../config/env.js";

/**
 * Prisma ORM 7 требует драйвер-адаптер: подключение к PostgreSQL выполняется
 * через @prisma/adapter-pg (драйвер node-pg) вместо встроенного Rust-движка.
 * Строка подключения берётся только из переменной окружения DATABASE_URL.
 */
export const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: env.DATABASE_URL,
    // Для облачных баз (например, Render) иногда нужно отключить проверку SSL-сертификата
    ...(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === "false"
      ? { ssl: { rejectUnauthorized: false } }
      : {}),
  }),
});
