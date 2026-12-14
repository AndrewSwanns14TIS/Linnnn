import { prisma } from "../lib/prisma.js";
import { verifyToken } from "../utils/jwt.js";
import { ApiError } from "../utils/ApiError.js";

function extractToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length).trim();
}

/** обязательная аутентификация: без валидного токена — 401 */
export async function authenticate(req, _res, next) {
  const token = extractToken(req);
  if (!token) {
    throw new ApiError(401, "Требуется авторизация: передайте токен в заголовке Authorization");
  }
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, "Токен недействителен или истёк");
  }
  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
  if (!user) {
    throw new ApiError(401, "Пользователь не найден");
  }
  req.user = user;
  next();
}

/** необязательная аутентификация: токен проверяется, его отсутствие не ошибка */
export async function authenticateOptional(req, _res, next) {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = verifyToken(token);
    req.user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
  } catch {
    // недействительный токен при необязательной аутентификации просто игнорируется
  }
  next();
}

/** проверка роли: доступ только администраторам — иначе 403 */
export function requireAdmin(req, _res, next) {
  if (req.user?.role !== "ADMIN") {
    throw new ApiError(403, "Доступ только для администратора");
  }
  next();
}
