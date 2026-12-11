/** Модульные тесты сервиса товаров */
import { jest } from "@jest/globals";
import { prismaMock } from "../helpers/prisma-mock.js";

const productsService = await import("../../src/services/products.service.js");

const PRODUCT_CARD = {
  id: true,
  name: true,
  description: true,
  price: true,
  stock: true,
  imageUrl: true,
  isActive: true,
  categoryId: true,
  createdAt: true,
  category: { select: { id: true, name: true } },
};

describe("products.service: listProducts", () => {
  beforeEach(() => {
    prismaMock.product.count.mockResolvedValue(0);
    prismaMock.product.findMany.mockResolvedValue([]);
  });

  test("поиск по названию, категории и диапазону цен попадает в where", async () => {
    await productsService.listProducts({
      search: "ноутбук",
      categoryId: 2,
      minPrice: 100000,
      maxPrice: 400000,
      includeInactive: false,
    });

    const where = prismaMock.product.findMany.mock.calls[0][0].where;
    expect(where.isActive).toBe(true);
    expect(where.name).toEqual({ contains: "ноутбук", mode: "insensitive" });
    expect(where.categoryId).toBe(2);
    expect(where.price).toEqual({ gte: 100000, lte: 400000 });
  });

  test("без фильтров показывает только активные товары", async () => {
    await productsService.listProducts({});
    const where = prismaMock.product.findMany.mock.calls[0][0].where;
    expect(where.isActive).toBe(true);
    expect(where.name).toBeUndefined();
  });

  test("администратор может включить скрытые товары", async () => {
    await productsService.listProducts({ includeInactive: true });
    expect(prismaMock.product.findMany.mock.calls[0][0].where.isActive).toBeUndefined();
  });

  test("возвращает мета-информацию пагинации", async () => {
    prismaMock.product.count.mockResolvedValue(25);
    const result = await productsService.listProducts({ page: 2, limit: 12 });
    expect(result.meta).toEqual({ total: 25, page: 2, limit: 12, pages: 3 });
    const args = prismaMock.product.findMany.mock.calls[0][0];
    expect(args.skip).toBe(12);
    expect(args.take).toBe(12);
  });
});

describe("products.service: getById и мутации", () => {
  test("getProductById бросает 404 для отсутствующего товара", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);
    await expect(productsService.getProductById(999)).rejects.toMatchObject({ status: 404 });
  });

  test("createProduct проверяет существование категории", async () => {
    prismaMock.category.findUnique.mockResolvedValue(null);
    await expect(
      productsService.createProduct({ name: "X", price: 100, categoryId: 42 })
    ).rejects.toMatchObject({ status: 400 });
    expect(prismaMock.product.create).not.toHaveBeenCalled();
  });

  test("createProduct создаёт товар и приводит цену к числу", async () => {
    prismaMock.category.findUnique.mockResolvedValue({ id: 1, name: "Наушники" });
    prismaMock.product.create.mockResolvedValue({
      id: 10,
      name: "Headphones X",
      description: "",
      price: "15990.00",
      stock: 5,
      imageUrl: null,
      isActive: true,
      categoryId: 1,
      createdAt: new Date(),
      category: { id: 1, name: "Наушники" },
    });

    const product = await productsService.createProduct({ name: "Headphones X", price: 15990, categoryId: 1 });
    expect(product.price).toBe(15990);
    expect(typeof product.price).toBe("number");
    const data = prismaMock.product.create.mock.calls[0][0].data;
    expect(data.select).toBeUndefined();
    // в create передаётся полный объект выбора полей
    expect(prismaMock.product.create.mock.calls[0][0].select).toEqual(PRODUCT_CARD);
  });

  test("updateProduct бросает 404 для отсутствующего товара", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);
    await expect(productsService.updateProduct(123, { price: 5 })).rejects.toMatchObject({ status: 404 });
  });

  test("deleteProduct удаляет существующий товар", async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: 3, imageUrl: null });
    prismaMock.product.delete.mockResolvedValue({ id: 3 });
    const result = await productsService.deleteProduct(3);
    expect(result.id).toBe(3);
    expect(prismaMock.product.delete).toHaveBeenCalledWith({ where: { id: 3 } });
  });
});
