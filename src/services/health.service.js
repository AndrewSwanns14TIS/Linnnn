import { prisma } from "../lib/prisma.js";

/**
 * Проверка состояния API и соединения с базой.
 * Используется мониторингом Render, systemd и smoke-тестами после обновления.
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
