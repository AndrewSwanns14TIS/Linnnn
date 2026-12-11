import { existsSync } from "node:fs";
import { env } from "./config/env.js";

// Prisma Client не хранится в git — он создается командой `npm run generate`.
// Проверяем его наличие до импорта приложения, чтобы вместо непонятной
// ошибки модуля показать инструкцию. Генератор 7.10 создает client.ts,
// но проверяем и client.js на случай будущих версий.
const clientDir = new URL("./generated/prisma/", import.meta.url);
if (!existsSync(new URL("client.ts", clientDir)) && !existsSync(new URL("client.js", clientDir))) {
  console.error("Prisma Client не сгенерирован. Сначала выполните: npm run generate");
  process.exit(1);
}

// Динамические импорты: выполняются ТОЛЬКО после проверки выше
const { createApp } = await import("./app.js");
const { prisma } = await import("./lib/prisma.js");

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`Internet Shop API запущен: http://localhost:${env.PORT} (режим: ${env.NODE_ENV})`);
});

// Корректное завершение: закрываем HTTP-сервер и соединение с базой
async function shutdown(signal) {
  console.log(`\nПолучен сигнал ${signal}, завершаем работу...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  // если клиентские соединения не закрылись за 10 секунд — выходим принудительно
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
