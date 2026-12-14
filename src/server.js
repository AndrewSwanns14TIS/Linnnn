import { existsSync } from "node:fs";
import { env } from "./config/env.js";

// prisma client не хранится в git — создаётся командой `npm run generate`.
// проверяем его до импорта приложения, чтобы показать инструкцию вместо ошибки модуля.
// генератор 7.10 создаёт client.ts, но проверяем и client.js на случай будущих версий.
const clientDir = new URL("./generated/prisma/", import.meta.url);
if (!existsSync(new URL("client.ts", clientDir)) && !existsSync(new URL("client.js", clientDir))) {
  console.error("Prisma Client не сгенерирован. Сначала выполните: npm run generate");
  process.exit(1);
}

// динамические импорты: только после проверки выше
const { createApp } = await import("./app.js");
const { prisma } = await import("./lib/prisma.js");

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`Internet Shop API запущен: http://localhost:${env.PORT} (режим: ${env.NODE_ENV})`);
});

// корректное завершение: закрываем http-сервер и соединение с базой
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
