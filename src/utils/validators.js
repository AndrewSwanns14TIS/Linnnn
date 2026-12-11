import { ApiError } from "./ApiError.js";

/** Простые декларативные проверки входных данных для контроллеров (без внешних зависимостей). */
export function assert(condition, message) {
  if (!condition) {
    throw new ApiError(400, message);
  }
}

export function requireString(value, field, { min = 1, max = 255 } = {}) {
  assert(typeof value === "string" && value.trim().length >= min, `Поле «${field}» обязательно`);
  assert(value.trim().length <= max, `Поле «${field}» не должно превышать ${max} символов`);
  return value.trim();
}

export function requireEmail(value) {
  const email = requireString(value, "email", { max: 320 }).toLowerCase();
  assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Некорректный формат email");
  return email;
}

export function requirePassword(value) {
  assert(typeof value === "string" && value.length >= 6, "Пароль должен содержать минимум 6 символов");
  assert(value.length <= 128, "Пароль не должен превышать 128 символов");
  return value;
}

export function requirePositiveNumber(value, field, { max = 10_000_000 } = {}) {
  const num = Number(value);
  assert(Number.isFinite(num) && num > 0, `Поле «${field}» должно быть положительным числом`);
  assert(num <= max, `Поле «${field}» не должно превышать ${max}`);
  return num;
}

export function requireInt(value, field, { min = 0, max = 100_000 } = {}) {
  const num = Number(value);
  assert(Number.isInteger(num) && num >= min && num <= max, `Поле «${field}» должно быть целым числом от ${min} до ${max}`);
  return num;
}

export function optionalString(value, field, { max = 2000 } = {}) {
  if (value === undefined || value === null || value === "") return undefined;
  assert(typeof value === "string", `Поле «${field}» должно быть строкой`);
  assert(value.length <= max, `Поле «${field}» не должно превышать ${max} символов`);
  return value;
}

export function requireEnum(value, field, allowed) {
  assert(allowed.includes(value), `Поле «${field}» должно быть одним из: ${allowed.join(", ")}`);
  return value;
}

export function requirePhone(value) {
  const phone = requireString(value, "телефон", { max: 20 });
  assert(/^[+()\d\s-]{5,20}$/.test(phone), "Некорректный номер телефона");
  return phone;
}
