import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";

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
