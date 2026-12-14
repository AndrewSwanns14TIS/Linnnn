/**
 * конфигурация jest 30 для esm-проекта (prisma orm 7 генерирует esm-код).
 * запуск: см. скрипты jest в package.json.
 * @type {import('jest').Config}
 */
export default {
  testEnvironment: "node",
  // корректное разрешение package exports у зависимостей (esm/cjs)
  testEnvironmentOptions: {
    customExportConditions: ["node", "node-import"],
  },
  // сгенерированный prisma client — typescript/esm
  extensionsToTreatAsEsm: [".ts"],
  // стандартный приём для esm: снимаем расширение .js, чтобы разрешить .ts
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transform: {
    // typescript-код prisma client превращаем в esm без изменения синтаксиса модулей
    "\\.ts$": ["babel-jest", { presets: ["@babel/preset-typescript"] }],
  },
  setupFiles: ["<rootDir>/tests/setup-env.cjs"],
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  resetMocks: true,
};
