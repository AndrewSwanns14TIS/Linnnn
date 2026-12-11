import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken } from "../utils/jwt.js";
import { hashPassword, verifyPassword } from "../utils/passwords.js";

/** Ответ API никогда не содержит пароль и его хеш */
function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function register({ email, password, name }) {
  const normalizedEmail = email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    throw new ApiError(409, "Пользователь с таким email уже зарегистрирован");
  }
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { email: normalizedEmail, passwordHash, name },
  });
  return { token: signToken(user), user: toPublicUser(user) };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  // Единое сообщение, чтобы не раскрывать, существует ли email в базе
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(401, "Неверный email или пароль");
  }
  return { token: signToken(user), user: toPublicUser(user) };
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(401, "Пользователь не найден");
  }
  return toPublicUser(user);
}
