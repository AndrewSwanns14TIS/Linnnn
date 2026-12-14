/** интеграционные тесты: health, аутентификация и категории */
import { jest } from "@jest/globals";
import request from "supertest";
import { app, resetDatabase, createUser, auth, createCategory } from "./helpers.js";
import { prisma } from "../../src/lib/prisma.js";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/health", () => {
  test("возвращает 200 и подтверждает соединение с базой", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.db).toBe(true);
  });
});

describe("POST /api/auth/register", () => {
  beforeEach(resetDatabase);

  test("создаёт пользователя: 201, токен, ответ без хеша пароля", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "Динара", email: "dinara@test.kz", password: "secret123" });

    expect(response.status).toBe(201);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe("dinara@test.kz");
    expect(response.body.user).not.toHaveProperty("passwordHash");
    const dbUser = await prisma.user.findUnique({ where: { email: "dinara@test.kz" } });
    expect(dbUser).not.toBeNull();
    expect(dbUser.passwordHash).not.toBe("secret123");
  });

  test("400 при некорректном email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "X", email: "не-email", password: "secret123" });
    expect(response.status).toBe(400);
    expect(response.body.message).toBeDefined();
  });

  test("400 при коротком пароле", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "X", email: "x@test.kz", password: "123" });
    expect(response.status).toBe(400);
  });

  test("409 при повторной регистрации того же email", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Первый", email: "dup@test.kz", password: "secret123" });
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: "Второй", email: "dup@test.kz", password: "secret456" });
    expect(response.status).toBe(409);
  });
});

describe("POST /api/auth/login и GET /api/auth/me", () => {
  beforeEach(resetDatabase);
  let user;

  beforeEach(async () => {
    user = await createUser({ email: "login@test.kz", password: "password123" });
  });

  test("успешный вход: 200 + токен", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "login@test.kz", password: "password123" });
    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.id).toBe(user.id);
  });

  test("неверный пароль: 401", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "login@test.kz", password: "wrong-password" });
    expect(response.status).toBe(401);
  });

  test("несуществующий email: 401", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "ghost@test.kz", password: "password123" });
    expect(response.status).toBe(401);
  });

  test("GET /api/auth/me с валидным токеном: 200", async () => {
    const response = await request(app).get("/api/auth/me").set(auth(user));
    expect(response.status).toBe(200);
    expect(response.body.email).toBe("login@test.kz");
  });

  test("без токена: 401", async () => {
    const response = await request(app).get("/api/auth/me");
    expect(response.status).toBe(401);
  });

  test("с подделанным токеном: 401", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set({ Authorization: "Bearer eyJhbGciOiJIUzI1NiJ9.fake.sig" });
    expect(response.status).toBe(401);
  });
});

describe("Категории: доступ и валидация", () => {
  beforeEach(resetDatabase);

  test("GET /api/categories доступен без авторизации: 200", async () => {
    await createCategory("Часы");
    const response = await request(app).get("/api/categories");
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].name).toBe("Часы");
  });

  test("создание категории администратором: 201", async () => {
    const admin = await createUser({ role: "ADMIN", email: "admin-cat@test.kz" });
    const response = await request(app)
      .post("/api/categories")
      .set(auth(admin))
      .send({ name: "Новая категория" });
    expect(response.status).toBe(201);
    expect(response.body.name).toBe("Новая категория");
  });

  test("создание категории покупателем: 403", async () => {
    const customer = await createUser({ email: "cat-cust@test.kz" });
    const response = await request(app)
      .post("/api/categories")
      .set(auth(customer))
      .send({ name: "Запрещено" });
    expect(response.status).toBe(403);
  });

  test("удаление непустой категории: 400", async () => {
    const admin = await createUser({ role: "ADMIN", email: "admin-del@test.kz" });
    const category = await createCategory("С игрушками");
    await prisma.product.create({
      data: { name: "Мяч", price: 500, stock: 3, categoryId: category.id },
    });
    const response = await request(app).delete(`/api/categories/${category.id}`).set(auth(admin));
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("Нельзя удалить");
  });
});
