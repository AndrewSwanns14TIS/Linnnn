// /**
//  * переменные окружения для тестов (загружается jest до импорта кода приложения).
//  * значения из ci/командной строки имеют приоритет; локальные подставляются как запасные.
//  */
// process.env.NODE_ENV = "test";

// if (!process.env.JWT_SECRET) {
//   process.env.JWT_SECRET = "test-secret-for-jest";
// }

// if (!process.env.DATABASE_URL) {
//   // интеграционные тесты требуют чистую базу (см. readme: локальный запуск тестов)
//   process.env.DATABASE_URL =
//     "postgresql://postgres:shop_secret@localhost:5433/shop_test";
// }

/**
 * переменные окружения для тестов (загружается jest до импорта кода приложения).
 */
const path = require('path');
const dotenv = require('dotenv');

// загружаем .env из корня проекта
dotenv.config({ path: path.resolve(__dirname, '../.env') });

process.env.NODE_ENV = "test";

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "test-secret-for-jest";
}

// если строка подключения не задана, берём запасной вариант из .env.
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgresql://postgres:1234@127.0.0.1:5432/internet_shop_test?schema=public";
}