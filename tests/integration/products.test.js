/** Интеграционные тесты маршрутов товаров: фильтры, CRUD, права доступа */
import { jest } from "@jest/globals";
import request from "supertest";
import { app, resetDatabase, createUser, auth, createCategory, createProduct } from "./helpers.js";
import { prisma } from "../../src/lib/prisma.js";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/products (каталог)", () => {
  beforeEach(resetDatabase);
  let category;

  beforeEach(async () => {
    category = await createCategory();
    await createProduct(category.id, { name: "Ноутбук Игровой", price: 300000, stock: 3 });
    await createProduct(category.id, { name: "Ноутбук Бюджетный", price: 120000, stock: 5 });
    await createProduct(category.id, { name: "Скрытый товар", isActive: false });
  });

  test("200: публичный список с пагинацией, скрытые товары не попадают", async () => {
    const response = await request(app).get("/api/products");
    expect(response.status).toBe(200);
    expect(response.body.meta.total).toBe(2);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data.every((p) => p.isActive)).toBe(true);
  });

  test("поиск по названию фильтрует каталог", async () => {
    const response = await request(app).get("/api/products?search=игровой");
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].name).toContain("Игровой");
  });

  test("фильтр по диапазону цен", async () => {
    const response = await request(app).get("/api/products?minPrice=200000&maxPrice=500000");
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].price).toBe(300000);
  });

  test("сортировка по возрастанию цены", async () => {
    const response = await request(app).get("/api/products?sort=price_asc");
    const prices = response.body.data.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test("400 при некорректной странице", async () => {
    const response = await request(app).get("/api/products?page=abc");
    expect(response.status).toBe(400);
  });

  test("GET /api/products/:id: 200 для существующего", async () => {
    const product = await createProduct(category.id);
    const response = await request(app).get(`/api/products/${product.id}`);
    expect(response.status).toBe(200);
    expect(response.body.category.name).toBe(category.name);
  });

  test("GET /api/products/999999: 404", async () => {
    const response = await request(app).get("/api/products/999999");
    expect(response.status).toBe(404);
  });

  test("includeInactive=true видит только администратор", async () => {
    const admin = await createUser({ role: "ADMIN" });
    const customer = await createUser({ email: "cust-inactive@test.kz" });

    const asAdmin = await request(app).get("/api/products?includeInactive=true").set(auth(admin));
    expect(asAdmin.body.meta.total).toBe(3);

    const asCustomer = await request(app)
      .get("/api/products?includeInactive=true")
      .set(auth(customer));
    expect(asCustomer.body.meta.total).toBe(2);
  });
});

describe("POST /api/products (создание, только админ)", () => {
  beforeEach(resetDatabase);
  let admin, customer, category;

  beforeEach(async () => {
    admin = await createUser({ role: "ADMIN" });
    customer = await createUser({ email: "cust-prod@test.kz" });
    category = await createCategory();
  });

  test("без токена: 401", async () => {
    const response = await request(app)
      .post("/api/products")
      .send({ name: "X", price: 100, categoryId: category.id });
    expect(response.status).toBe(401);
  });

  test("покупатель: 403", async () => {
    const response = await request(app)
      .post("/api/products")
      .set(auth(customer))
      .send({ name: "X", price: 100, categoryId: category.id });
    expect(response.status).toBe(403);
  });

  test("администратор: 201 и товар появляется в каталоге", async () => {
    const response = await request(app)
      .post("/api/products")
      .set(auth(admin))
      .send({ name: "Мышь оптическая", price: 7990, stock: 15, categoryId: category.id, description: "Тихая" });
    expect(response.status).toBe(201);
    expect(response.body.id).toBeGreaterThan(0);
    const fromCatalog = await request(app).get(`/api/products/${response.body.id}`);
    expect(fromCatalog.status).toBe(200);
  });

  test("отрицательная цена: 400", async () => {
    const response = await request(app)
      .post("/api/products")
      .set(auth(admin))
      .send({ name: "X", price: -5, categoryId: category.id });
    expect(response.status).toBe(400);
  });

  test("несуществующая категория: 400", async () => {
    const response = await request(app)
      .post("/api/products")
      .set(auth(admin))
      .send({ name: "X", price: 100, categoryId: 999999 });
    expect(response.status).toBe(400);
  });
});

describe("PUT и DELETE /api/products", () => {
  beforeEach(resetDatabase);
  let admin, customer, category, product;

  beforeEach(async () => {
    admin = await createUser({ role: "ADMIN" });
    customer = await createUser({ email: "cust-put@test.kz" });
    category = await createCategory();
    product = await createProduct(category.id);
  });

  test("обновление администратором: 200", async () => {
    const response = await request(app)
      .put(`/api/products/${product.id}`)
      .set(auth(admin))
      .send({ price: 25000, stock: 4 });
    expect(response.status).toBe(200);
    expect(response.body.price).toBe(25000);
    expect(response.body.stock).toBe(4);
  });

  test("обновление с невалидной ценой: 400", async () => {
    const response = await request(app)
      .put(`/api/products/${product.id}`)
      .set(auth(admin))
      .send({ price: "много" });
    expect(response.status).toBe(400);
  });

  test("обновление покупателем: 403", async () => {
    const response = await request(app)
      .put(`/api/products/${product.id}`)
      .set(auth(customer))
      .send({ price: 1 });
    expect(response.status).toBe(403);
  });

  test("удаление администратором: 200, затем 404 при повторном чтении", async () => {
    const response = await request(app).delete(`/api/products/${product.id}`).set(auth(admin));
    expect(response.status).toBe(200);
    const after = await request(app).get(`/api/products/${product.id}`);
    expect(after.status).toBe(404);
  });

  test("удаление несуществующего товара: 404", async () => {
    const response = await request(app).delete("/api/products/999999").set(auth(admin));
    expect(response.status).toBe(404);
  });

  test("удаление покупателем: 403", async () => {
    const response = await request(app)
      .delete(`/api/products/${product.id}`)
      .set(auth(customer));
    expect(response.status).toBe(403);
  });
});
