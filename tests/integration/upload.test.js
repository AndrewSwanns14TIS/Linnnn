/** интеграционные тесты загрузки изображений товаров (безопасность и права доступа) */
import { jest } from "@jest/globals";
import request from "supertest";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { app, resetDatabase, createUser, auth, createCategory, createProduct, PNG_1X1 } from "./helpers.js";
import { prisma } from "../../src/lib/prisma.js";
import { uploadsDir } from "../../src/middleware/upload.js";

afterAll(async () => {
  await prisma.$disconnect();
});

/** удалить файл изображения, созданный тестом */
async function cleanupFile(imageUrl) {
  if (!imageUrl) return;
  const filename = imageUrl.replace("/uploads/", "");
  try {
    await unlink(path.join(uploadsDir, filename));
  } catch {
    // файл мог не создаться при ошибке загрузки — не страшно
  }
}

describe("POST /api/products/:id/image", () => {
  beforeEach(resetDatabase);
  let admin, customer, category, product;

  beforeEach(async () => {
    admin = await createUser({ role: "ADMIN" });
    customer = await createUser({ email: "upload-cust@test.kz" });
    category = await createCategory();
    product = await createProduct(category.id);
  });

  test("администратор загружает PNG: 201, imageUrl присвоен, файл на диске", async () => {
    const response = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(admin))
      .attach("image", PNG_1X1, { filename: "product.png", contentType: "image/png" });

    expect(response.status).toBe(201);
    expect(response.body.imageUrl).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/);

    const dbProduct = await prisma.product.findUnique({ where: { id: product.id } });
    expect(dbProduct.imageUrl).toBe(response.body.imageUrl);

    await cleanupFile(response.body.imageUrl);
  });

  test("имя файла генерирует сервер, а не клиент", async () => {
    const response = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(admin))
      .attach("image", PNG_1X1, { filename: "../../evil.png", contentType: "image/png" });
    // path traversal исключен: имя всегда случайное hex
    expect(response.body.imageUrl).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/);
    await cleanupFile(response.body.imageUrl);
  });

  test("файл с недопустимым расширением (.txt): 400", async () => {
    const response = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(admin))
      .attach("image", Buffer.from("не картинка"), { filename: "doc.txt", contentType: "text/plain" });
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("только изображения");
  });

  test("расширение не соответствует содержимому: 400", async () => {
    const response = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(admin))
      .attach("image", Buffer.from("текст вместо картинки"), { filename: "fake.jpg", contentType: "text/plain" });
    expect(response.status).toBe(400);
  });

  test("файл больше лимита (6 МБ): 400", async () => {
    const bigBuffer = Buffer.alloc(6 * 1024 * 1024, 1);
    const response = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(admin))
      .attach("image", bigBuffer, { filename: "big.png", contentType: "image/png" });
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("большой");
  });

  test("без токена: 401", async () => {
    const response = await request(app)
      .post(`/api/products/${product.id}/image`)
      .attach("image", PNG_1X1, { filename: "x.png", contentType: "image/png" });
    expect(response.status).toBe(401);
  });

  test("покупатель: 403", async () => {
    const response = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(customer))
      .attach("image", PNG_1X1, { filename: "x.png", contentType: "image/png" });
    expect(response.status).toBe(403);
  });

  test("для несуществующего товара: 404", async () => {
    const response = await request(app)
      .post("/api/products/999999/image")
      .set(auth(admin))
      .attach("image", PNG_1X1, { filename: "x.png", contentType: "image/png" });
    expect(response.status).toBe(404);
  });

  test("без файла: 400", async () => {
    const response = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(admin));
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("Файл не передан");
  });

  test("загруженное изображение доступно по URL и замещает старое", async () => {
    const first = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(admin))
      .attach("image", PNG_1X1, { filename: "a.png", contentType: "image/png" });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post(`/api/products/${product.id}/image`)
      .set(auth(admin))
      .attach("image", PNG_1X1, { filename: "b.png", contentType: "image/png" });
    expect(second.body.imageUrl).not.toBe(first.body.imageUrl);

    const served = await request(app).get(second.body.imageUrl);
    expect(served.status).toBe(200);

    await cleanupFile(first.body.imageUrl);
    await cleanupFile(second.body.imageUrl);
  });
});
