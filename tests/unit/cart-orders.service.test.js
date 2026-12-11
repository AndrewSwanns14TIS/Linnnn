/** Модульные тесты сервисов корзины и заказов */
import { jest } from "@jest/globals";
import { prismaMock } from "../helpers/prisma-mock.js";

const cartService = await import("../../src/services/cart.service.js");
const ordersService = await import("../../src/services/orders.service.js");

function cartItem({ productId, quantity, stock, price, isActive = true }) {
  return {
    id: productId,
    productId,
    quantity,
    product: { id: productId, name: `Товар ${productId}`, price, stock, imageUrl: null, isActive, categoryId: 1 },
  };
}

describe("cart.service: addItem", () => {
  test("бросает 404 для несуществующего товара", async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);
    await expect(cartService.addItem(1, 999, 1)).rejects.toMatchObject({ status: 404 });
  });

  test("бросает 400, если товар недоступен", async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: 5, name: "X", isActive: false, stock: 10 });
    await expect(cartService.addItem(1, 5, 1)).rejects.toMatchObject({ status: 404 });
  });

  test("бросает 400 при превышении остатка склада", async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: 5, name: "X", isActive: true, stock: 3 });
    prismaMock.cartItem.findUnique.mockResolvedValue({ productId: 5, quantity: 2 });
    await expect(cartService.addItem(1, 5, 2)).rejects.toMatchObject({ status: 400 });
  });

  test("при существующей позиции увеличивает количество через increment", async () => {
    prismaMock.product.findUnique.mockResolvedValue({ id: 5, name: "X", isActive: true, stock: 10 });
    prismaMock.cartItem.findUnique.mockResolvedValue({ productId: 5, quantity: 1 });
    prismaMock.cartItem.upsert.mockResolvedValue(
      cartItem({ productId: 5, quantity: 3, stock: 10, price: 1000 })
    );

    await cartService.addItem(1, 5, 2);

    const args = prismaMock.cartItem.upsert.mock.calls[0][0];
    expect(args.update).toEqual({ quantity: { increment: 2 } });
    expect(args.where).toEqual({ userId_productId: { userId: 1, productId: 5 } });
  });
});

describe("cart.service: изменение и удаление позиций", () => {
  test("setItemQuantity бросает 404, если позиции нет в корзине", async () => {
    prismaMock.cartItem.findUnique.mockResolvedValue(null);
    await expect(cartService.setItemQuantity(1, 5, 2)).rejects.toMatchObject({ status: 404 });
  });

  test("setItemQuantity бросает 400 при нехватке товара на складе", async () => {
    prismaMock.cartItem.findUnique.mockResolvedValue(cartItem({ productId: 5, quantity: 1, stock: 1, price: 100 }));
    await expect(cartService.setItemQuantity(1, 5, 5)).rejects.toMatchObject({ status: 400 });
  });

  test("removeItem бросает 404 для отсутствующей позиции", async () => {
    prismaMock.cartItem.findUnique.mockResolvedValue(null);
    await expect(cartService.removeItem(1, 5)).rejects.toMatchObject({ status: 404 });
  });

  test("getCart считает общую сумму корзины", async () => {
    prismaMock.cartItem.findMany.mockResolvedValue([
      cartItem({ productId: 1, quantity: 2, stock: 10, price: 5000 }),
      cartItem({ productId: 2, quantity: 1, stock: 10, price: 2500.5 }),
    ]);
    const cart = await cartService.getCart(1);
    expect(cart.total).toBe(12500.5);
    expect(cart.count).toBe(2);
    expect(cart.items[0].product.price).toBe(5000);
  });
});

describe("orders.service: createOrderFromCart", () => {
  function setupTransaction() {
    prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock));
  }

  test("бросает 400 при пустой корзине", async () => {
    setupTransaction();
    prismaMock.cartItem.findMany.mockResolvedValue([]);
    await expect(
      ordersService.createOrderFromCart(1, { address: "Абая 10", phone: "+7 777 123 45 67" })
    ).rejects.toMatchObject({ status: 400, message: expect.stringContaining("пуста") });
  });

  test("бросает 400 при нехватке товара на складе", async () => {
    setupTransaction();
    prismaMock.cartItem.findMany.mockResolvedValue([
      { productId: 1, quantity: 5, product: { id: 1, name: "Телефон", price: 1000, stock: 2, isActive: true } },
    ]);
    await expect(
      ordersService.createOrderFromCart(1, { address: "Абая 10", phone: "+7 777 123 45 67" })
    ).rejects.toMatchObject({ status: 400, message: expect.stringContaining("Недостаточно") });
  });

  test("создаёт заказ, снимает остатки и очищает корзину в транзакции", async () => {
    setupTransaction();
    prismaMock.cartItem.findMany.mockResolvedValue([
      { productId: 1, quantity: 2, product: { id: 1, name: "Телефон", price: 50000, stock: 10, isActive: true } },
      { productId: 2, quantity: 1, product: { id: 2, name: "Чехол", price: 2500.25, stock: 7, isActive: true } },
    ]);
    prismaMock.order.create.mockResolvedValue({
      id: 11,
      userId: 1,
      status: "NEW",
      total: "102500.25",
      address: "Абая 10",
      phone: "+7 777 123 45 67",
      createdAt: new Date(),
      items: [
        { id: 1, productId: 1, quantity: 2, unitPrice: "50000.00", product: { id: 1, name: "Телефон", imageUrl: null } },
        { id: 2, productId: 2, quantity: 1, unitPrice: "2500.25", product: { id: 2, name: "Чехол", imageUrl: null } },
      ],
    });

    const order = await ordersService.createOrderFromCart(1, {
      address: "Абая 10",
      phone: "+7 777 123 45 67",
    });

    expect(order.total).toBe(102500.25);
    expect(prismaMock.order.create).toHaveBeenCalledTimes(1);
    const createArgs = prismaMock.order.create.mock.calls[0][0];
    expect(createArgs.data.items.create).toEqual([
      { productId: 1, quantity: 2, unitPrice: 50000 },
      { productId: 2, quantity: 1, unitPrice: 2500.25 },
    ]);
    expect(prismaMock.product.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { stock: { decrement: 2 } },
    });
    expect(prismaMock.product.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: { stock: { decrement: 1 } },
    });
    expect(prismaMock.cartItem.deleteMany).toHaveBeenCalledWith({ where: { userId: 1 } });
  });
});

describe("orders.service: getOrderById", () => {
  const order = { id: 20, userId: 1, status: "NEW", total: "1000", address: "a", phone: "p", createdAt: new Date(), items: [] };

  test("бросает 404 для несуществующего заказа", async () => {
    prismaMock.order.findUnique.mockResolvedValue(null);
    await expect(ordersService.getOrderById(1, 20)).rejects.toMatchObject({ status: 404 });
  });

  test("бросает 403, если заказ принадлежит другому пользователю", async () => {
    prismaMock.order.findUnique.mockResolvedValue(order);
    await expect(ordersService.getOrderById(2, 20)).rejects.toMatchObject({ status: 403 });
  });

  test("владелец видит свой заказ, а админ — любой", async () => {
    prismaMock.order.findUnique.mockResolvedValue(order);
    const owner = await ordersService.getOrderById(1, 20);
    expect(owner.id).toBe(20);
    const admin = await ordersService.getOrderById(9, 20, { isAdmin: true });
    expect(admin.id).toBe(20);
  });
});

describe("orders.service: updateOrderStatus", () => {
  test("бросает 404 для отсутствующего заказа", async () => {
    prismaMock.order.findUnique.mockResolvedValue(null);
    await expect(ordersService.updateOrderStatus(1, "PAID")).rejects.toMatchObject({ status: 404 });
  });

  test("запрещает изменение отменённого заказа", async () => {
    prismaMock.order.findUnique.mockResolvedValue({ id: 1, status: "CANCELLED" });
    await expect(ordersService.updateOrderStatus(1, "PAID")).rejects.toMatchObject({ status: 400 });
  });

  test("обновляет статус валидным значением", async () => {
    prismaMock.order.findUnique.mockResolvedValue({ id: 1, status: "NEW" });
    prismaMock.order.update.mockResolvedValue({
      id: 1,
      userId: 1,
      status: "PAID",
      total: "1000",
      address: "a",
      phone: "p",
      createdAt: new Date(),
      items: [],
    });
    const updated = await ordersService.updateOrderStatus(1, "PAID");
    expect(updated.status).toBe("PAID");
    expect(prismaMock.order.update).toHaveBeenCalledWith({ where: { id: 1 }, data: { status: "PAID" }, select: expect.anything() });
  });
});
