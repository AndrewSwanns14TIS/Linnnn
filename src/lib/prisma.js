import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../config/env.js";

/** prisma orm 7 требует драйвер-адаптер: postgresql через @prisma/adapter-pg (node-pg) вместо rust-движка. строка подключения — только из переменной окружения. */
export const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: env.DATABASE_URL,
    // для облачных баз (например, render) иногда нужно отключить проверку ssl-сертификата
    ...(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === "false"
      ? { ssl: { rejectUnauthorized: false } }
      : {}),
  }),
});
