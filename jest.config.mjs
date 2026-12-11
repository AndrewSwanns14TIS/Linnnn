/**
 * Конфигурация Jest 30 для ESM-проекта (Prisma ORM 7 генерирует ESM-код).
 * Запуск: NODE_OPTIONS=--experimental-vm-modules jest (см. скрипты package.json).
 * @type {import('jest').Config}
 */
export default {
  testEnvironment: "node",
  // Корректное разрешение package exports у зависимостей (ESM/CJS)
  testEnvironmentOptions: {
    customExportConditions: ["node", "node-import"],
  },
  // Сгенерированный Prisma Client — TypeScript/ESM
  extensionsToTreatAsEsm: [".ts"],
  // Стандартный приём для ESM: снимаем расширение .js, чтобы разрешить .ts
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transform: {
    // TypeScript-код Prisma Client превращаем в ESM без изменения синтаксиса модулей
    "\\.ts$": ["babel-jest", { presets: ["@babel/preset-typescript"] }],
  },
  setupFiles: ["<rootDir>/tests/setup-env.cjs"],
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  resetMocks: true,
};
