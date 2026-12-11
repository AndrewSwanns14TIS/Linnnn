/**
 * Переменные окружения для тестов (загружается Jest до импорта кода приложения).
 * Значения из CI/командной строки имеют приоритет; локальные подставляются как запасные.
 */
process.env.NODE_ENV = "test";

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "test-secret-for-jest";
}

if (!process.env.DATABASE_URL) {
  // Интеграционные тесты требуют чистую базу (см. README: локальный запуск тестов)
  process.env.DATABASE_URL =
    "postgresql://postgres:shop_secret@localhost:5433/shop_test";
}
