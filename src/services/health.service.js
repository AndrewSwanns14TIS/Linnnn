import { prisma } from "../lib/prisma.js";

/**
 * проверка состояния api и соединения с базой.
 * используется мониторингом render, systemd и smoke-тестами.
 */
export async function checkHealth() {
  const startedAt = Date.now();
  let dbOk = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOk = true;
  } catch (error) {
    return {
      status: "error",
      db: false,
      dbError: process.env.NODE_ENV === "test" ? String(error.message) : undefined,
    };
  }
  return {
    status: "ok",
    db: dbOk,
    dbLatencyMs: Date.now() - startedAt,
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}
