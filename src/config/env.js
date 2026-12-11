import "dotenv/config";

/**
 * Централизованный доступ к переменным окружения.
 * Секреты (JWT_SECRET, DATABASE_URL) читаются только из окружения и никогда не хранятся в коде.
 */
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

function num(name, fallback) {
  const parsed = Number(process.env[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  isProduction: process.env.NODE_ENV === "production",
  isTest: process.env.NODE_ENV === "test",

  PORT: num("PORT", 3000),

  get DATABASE_URL() {
    return required("DATABASE_URL");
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
