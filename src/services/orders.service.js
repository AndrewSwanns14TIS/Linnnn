import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/ApiError.js";

export const ORDER_STATUSES = ["NEW", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"];

const ORDER_WITH_ITEMS = {
  id: true,
  userId: true,
  status: true,
  total: true,
  address: true,
  phone: true,
  createdAt: true,
  items: {
    select: {
      id: true,
      productId: true,
      quantity: true,
      unitPrice: true,
      product: { select: { id: true, name: true, imageUrl: true } },
    },
  },
};

function toOrderDto(order) {
  return {
    ...order,
    total: Number(order.total),
    items: order.items.map((item) => ({ ...item, unitPrice: Number(item.unitPrice) })),
  };
}

/**
 * Оформление заказа из корзины: атомарная транзакция.
 * Проверяет наличие товаров, снимает остатки со склада, создаёт заказ и очищает корзину.
 */
export async function createOrderFromCart(userId, { address, phone }) {
  return prisma.$transaction(async (tx) => {
    const cartItems = await tx.cartItem.findMany({
      where: { userId },
      include: { product: true },
      orderBy: { id: "asc" },
    });
    if (cartItems.length === 0) {
      throw new ApiError(400, "Корзина пуста — нечего оформлять");
    }

    let total = 0;
    const orderItems = [];
    for (const item of cartItems) {
      const { product, quantity } = item;
      if (!product.isActive) {
        throw new ApiError(400, `Товар «${product.name}» больше не продаётся`);
      }
      if (product.stock < quantity) {
        throw new ApiError(
          400,
          `Недостаточно товара «${product.name}» на складе: осталось ${product.stock} шт.`
        );
      }
      total += Number(product.price) * quantity;
      orderItems.push({ productId: product.id, quantity, unitPrice: product.price });
    }

    const order = await tx.order.create({
      data: {
        userId,
        status: "NEW",
        total: Math.round(total * 100) / 100,
        address,
        phone,
        items: { create: orderItems },
      },
      select: ORDER_WITH_ITEMS,
    });

    for (const item of cartItems) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    await tx.cartItem.deleteMany({ where: { userId } });

    return toOrderDto(order);
  });
}

export async function listUserOrders(userId) {
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: ORDER_WITH_ITEMS,
  });
  return orders.map(toOrderDto);
}

export async function getOrderById(userId, orderId, { isAdmin = false } = {}) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: ORDER_WITH_ITEMS,
  });
  if (!order) {
    throw new ApiError(404, "Заказ не найден");
  }
  if (!isAdmin && order.userId !== userId) {
    throw new ApiError(403, "Доступ к чужому заказу запрещён");
  }
  return toOrderDto(order);
}

export async function updateOrderStatus(orderId, status) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw new ApiError(404, "Заказ не найден");
  }
  if (order.status === "CANCELLED") {
    throw new ApiError(400, "Отменённый заказ нельзя изменить");
  }
  if (status === "CANCELLED" && order.status !== "NEW") {
    throw new ApiError(400, "Отменить можно только новый заказ");
  }
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status },
    select: ORDER_WITH_ITEMS,
  });
  return toOrderDto(updated);
}

export async function listAllOrders() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    select: ORDER_WITH_ITEMS,
  });
  return orders.map(toOrderDto);
}
