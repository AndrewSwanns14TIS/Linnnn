import dotenv from "dotenv";

// .env перебивает системные переменные windows; в тестах — нет
dotenv.config({ override: process.env.NODE_ENV !== "test" });

/**
 * Централизованный доступ к переменным окружения.
 * Секреты (JWT_SECRET, DATABASE_URL) читаются только из окружения и никогда не хранятся в коде.
 */

// переменная обязательна; без неё — понятная ошибка
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Переменная окружения ${name} не задана. Скопируйте .env.example в .env ` +
        `(Windows: copy .env.example .env), заполните её и перезапустите приложение.`
    );
  }
  return value;
}

// число больше нуля с запасным значением
function num(name, fallback) {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

// строка подключения к postgres; плейсхолдер HOST из шаблона — понятная ошибка
function databaseUrl() {
  const url = required("DATABASE_URL");
  if (!/^postgres(ql)?:\/\//.test(url)) {
    throw new Error(
      `DATABASE_URL должен начинаться с postgresql://. Пример: ` +
        `postgresql://postgres:ПАРОЛЬ@127.0.0.1:5432/shop_dev. Сейчас: «${url}».`
    );
  }
  let hostname = "";
  try {
    hostname = new URL(url).hostname;
  } catch {
    // невалидный url разберёт сам pg с его ошибкой подключения
  }
  if (hostname.toLowerCase() === "host") {
    throw new Error(
      `В DATABASE_URL остался плейсхолдер «HOST» из шаблона. Замените его на адрес сервера БД, ` +
        `например 127.0.0.1: postgresql://postgres:ПАРОЛЬ@127.0.0.1:5432/shop_dev`
    );
  }
  return url;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  isProduction: process.env.NODE_ENV === "production",
  isTest: process.env.NODE_ENV === "test",

  PORT: num("PORT", 3000),

  get DATABASE_URL() {
    return databaseUrl();
  },

  get JWT_SECRET() {
    return required("JWT_SECRET");
  },

  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "7d",

  /** Разрешённые источники CORS: список через запятую либо * для всех */
  CORS_ORIGINS: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : ["*"],

  UPLOAD_DIR: process.env.UPLOAD_DIR ?? "uploads",
  MAX_IMAGE_SIZE_MB: num("MAX_IMAGE_SIZE_MB", 5),

  RATE_LIMIT_WINDOW_MINUTES: num("RATE_LIMIT_WINDOW_MINUTES", 15),
  RATE_LIMIT_MAX: num("RATE_LIMIT_MAX", 300),
  AUTH_RATE_LIMIT_MAX: num("AUTH_RATE_LIMIT_MAX", 10),
};
