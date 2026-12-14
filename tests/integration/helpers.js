/**
 * общие помощники интеграционных тестов: приложение для supertest,
 * очистка базы и фабрики пользователей/категорий/товаров.
 */
import request from "supertest";
import bcrypt from "bcryptjs";
import { prisma } from "../../src/lib/prisma.js";
import { createApp } from "../../src/app.js";
import { signToken } from "../../src/utils/jwt.js";

export const app = createApp();

export async function resetDatabase() {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
}

export async function createUser({
  email = "user@test.kz",
  name = "Тестовый пользователь",
  role = "CUSTOMER",
  password = "password123",
} = {}) {
  return prisma.user.create({
    data: { email, name, role, passwordHash: await bcrypt.hash(password, 10) },
  });
}

export function auth(user) {
  return { Authorization: `Bearer ${signToken(user)}` };
}

export async function createCategory(name = "Электроника") {
  return prisma.category.create({ data: { name } });
}

export async function createProduct(categoryId, overrides = {}) {
  return prisma.product.create({
    data: {
      name: "Тестовый товар",
      description: "Описание тестового товара",
      price: 19990,
      stock: 10,
      categoryId,
      ...overrides,
    },
  });
}

/** минимальный валидный png 1×1 пиксель */
export const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);
