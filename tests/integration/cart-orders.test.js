/** интеграционные тесты корзины и оформления заказа */
import { jest } from "@jest/globals";
import request from "supertest";
import { app, resetDatabase, createUser, auth, createCategory, createProduct } from "./helpers.js";
import { prisma } from "../../src/lib/prisma.js";

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Корзина: /api/cart", () => {
  beforeEach(resetDatabase);
  let user, category, product;

  beforeEach(async () => {
    user = await createUser({ email: "cart@test.kz" });
    category = await createCategory();
    product = await createProduct(category.id, { stock: 5 });
  });

  test("без авторизации: 401", async () => {
    const response = await request(app).get("/api/cart");
    expect(response.status).toBe(401);
  });

  test("добавление товара: 201", async () => {
    const response = await request(app)
      .post("/api/cart/items")
      .set(auth(user))
      .send({ productId: product.id, quantity: 2 });
    expect(response.status).toBe(201);
    expect(response.body.quantity).toBe(2);
  });

  test("добавление несуществующего товара: 404", async () => {
    const response = await request(app)
      .post("/api/cart/items")
      .set(auth(user))
      .send({ productId: 999999, quantity: 1 });
    expect(response.status).toBe(404);
  });

  test("невалидное количество: 400", async () => {
    const response = await request(app)
      .post("/api/cart/items")
      .set(auth(user))
      .send({ productId: product.id, quantity: 0 });
    expect(response.status).toBe(400);
  });

  test("превышение остатка склада: 400", async () => {
    const response = await request(app)
      .post("/api/cart/items")
      .set(auth(user))
      .send({ productId: product.id, quantity: 99 });
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("На складе");
  });

  test("повторное добавление суммирует количество", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 1 });
    const response = await request(app)
      .post("/api/cart/items")
      .set(auth(user))
      .send({ productId: product.id, quantity: 2 });
    expect(response.body.quantity).toBe(3);
  });

  test("GET /api/cart возвращает позиции и общую сумму", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 2 });
    const response = await request(app).get("/api/cart").set(auth(user));
    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.total).toBe(product.price * 2);
  });

  test("PUT изменяет количество, DELETE удаляет позицию", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 2 });
    const updated = await request(app)
      .put(`/api/cart/items/${product.id}`)
      .set(auth(user))
      .send({ quantity: 4 });
    expect(updated.status).toBe(200);
    expect(updated.body.quantity).toBe(4);

    const removed = await request(app).delete(`/api/cart/items/${product.id}`).set(auth(user));
    expect(removed.status).toBe(200);
    const cart = await request(app).get("/api/cart").set(auth(user));
    expect(cart.body.count).toBe(0);
  });

  test("PUT для товара, которого нет в корзине: 404", async () => {
    const response = await request(app)
      .put(`/api/cart/items/${product.id}`)
      .set(auth(user))
      .send({ quantity: 1 });
    expect(response.status).toBe(404);
  });

  test("DELETE /api/cart очищает корзину", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 2 });
    const cleared = await request(app).delete("/api/cart").set(auth(user));
    expect(cleared.status).toBe(200);
    const cart = await request(app).get("/api/cart").set(auth(user));
    expect(cart.body.count).toBe(0);
  });
});

describe("Оформление заказа: POST /api/orders", () => {
  beforeEach(resetDatabase);
  let user, other, category, product;

  beforeEach(async () => {
    user = await createUser({ email: "order@test.kz" });
    other = await createUser({ email: "other@test.kz" });
    category = await createCategory();
    product = await createProduct(category.id, { price: 10000, stock: 10 });
  });

  test("пустая корзина: 400", async () => {
    const response = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "+7 777 123 45 67" });
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("пуста");
  });

  test("некорректный телефон: 400", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 1 });
    const response = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "abc" });
    expect(response.status).toBe(400);
  });

  test("успешное оформление: 201, остатки сняты, корзина очищена", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 3 });
    const response = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "г. Астана, ул. Кабанбай батыра 53", phone: "+7 701 555 22 33" });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe("NEW");
    expect(response.body.total).toBe(30000);
    expect(response.body.items).toHaveLength(1);

    const dbProduct = await prisma.product.findUnique({ where: { id: product.id } });
    expect(dbProduct.stock).toBe(7);
    const cart = await request(app).get("/api/cart").set(auth(user));
    expect(cart.body.count).toBe(0);
  });

  test("нехватка товара на складе при оформлении: 400", async () => {
    // товар добавляют, пока он есть на складе, но к моменту заказа остаток уменьшился
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 5 });
    await prisma.product.update({ where: { id: product.id }, data: { stock: 1 } });
    const response = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "+7 777 123 45 67" });
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("Недостаточно");
    // корзина сохранилась — покупатель может скорректировать заказ
    const cart = await request(app).get("/api/cart").set(auth(user));
    expect(cart.body.count).toBe(1);
  });

  test("GET /api/orders/mine возвращает заказы пользователя", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 1 });
    await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "+7 777 123 45 67" });
    const response = await request(app).get("/api/orders/mine").set(auth(user));
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].items[0].product.name).toBe(product.name);
  });

  test("чужой заказ недоступен: 403", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 1 });
    const created = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "+7 777 123 45 67" });
    const response = await request(app).get(`/api/orders/${created.body.id}`).set(auth(other));
    expect(response.status).toBe(403);
  });

  test("администратор может открыть чужой заказ: 200", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 1 });
    const created = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "+7 777 123 45 67" });
    const admin = await createUser({ role: "ADMIN", email: "admin-orders@test.kz" });
    const response = await request(app).get(`/api/orders/${created.body.id}`).set(auth(admin));
    expect(response.status).toBe(200);
  });

  test("GET несуществующего заказа: 404", async () => {
    const response = await request(app).get("/api/orders/999999").set(auth(user));
    expect(response.status).toBe(404);
  });

  test("администратор меняет статус заказа: 200", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 1 });
    const created = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "+7 777 123 45 67" });
    const admin = await createUser({ role: "ADMIN", email: "admin-status@test.kz" });
    const response = await request(app)
      .patch(`/api/orders/${created.body.id}/status`)
      .set(auth(admin))
      .send({ status: "PAID" });
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("PAID");
  });

  test("недопустимый статус: 400", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 1 });
    const created = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "+7 777 123 45 67" });
    const admin = await createUser({ role: "ADMIN", email: "admin-status2@test.kz" });
    const response = await request(app)
      .patch(`/api/orders/${created.body.id}/status`)
      .set(auth(admin))
      .send({ status: "УПЛЫЛ" });
    expect(response.status).toBe(400);
  });

  test("покупатель не может менять статус: 403", async () => {
    await request(app).post("/api/cart/items").set(auth(user)).send({ productId: product.id, quantity: 1 });
    const created = await request(app)
      .post("/api/orders")
      .set(auth(user))
      .send({ address: "ул. Абая 10", phone: "+7 777 123 45 67" });
    const response = await request(app)
      .patch(`/api/orders/${created.body.id}/status`)
      .set(auth(user))
      .send({ status: "PAID" });
    expect(response.status).toBe(403);
  });
});
