import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/ApiError.js";

const CART_WITH_PRODUCT = {
  id: true,
  productId: true,
  quantity: true,
  product: {
    select: {
      id: true,
      name: true,
      price: true,
      stock: true,
      imageUrl: true,
      isActive: true,
      categoryId: true,
    },
  },
};

export async function getCart(userId) {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { id: "asc" },
    select: CART_WITH_PRODUCT,
  });
  const dtoItems = items.map((item) => ({
    ...item,
    product: { ...item.product, price: Number(item.product.price) },
  }));
  const total = dtoItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  return { items: dtoItems, total: Math.round(total * 100) / 100, count: dtoItems.length };
}

export async function addItem(userId, productId, quantity) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) {
    throw new ApiError(404, "Товар не найден");
  }
  if (product.stock < 1) {
    throw new ApiError(400, "Товара нет в наличии");
  }
  const existing = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  const desired = (existing?.quantity ?? 0) + quantity;
  if (desired > product.stock) {
    throw new ApiError(400, `На складе только ${product.stock} шт. товара «${product.name}»`);
  }
  const item = await prisma.cartItem.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId, quantity },
    update: { quantity: { increment: quantity } },
    select: CART_WITH_PRODUCT,
  });
  return { ...item, product: { ...item.product, price: Number(item.product.price) } };
}

export async function setItemQuantity(userId, productId, quantity) {
  const item = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId } },
    select: CART_WITH_PRODUCT,
  });
  if (!item) {
    throw new ApiError(404, "Товар отсутствует в корзине");
  }
  if (quantity > item.product.stock) {
    throw new ApiError(400, `На складе только ${item.product.stock} шт. товара «${item.product.name}»`);
  }
  const updated = await prisma.cartItem.update({
    where: { userId_productId: { userId, productId } },
    data: { quantity },
    select: CART_WITH_PRODUCT,
  });
  return { ...updated, product: { ...updated.product, price: Number(updated.product.price) } };
}

export async function removeItem(userId, productId) {
  const item = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (!item) {
    throw new ApiError(404, "Товар отсутствует в корзине");
  }
  await prisma.cartItem.delete({ where: { userId_productId: { userId, productId } } });
  return { productId, message: "Товар удалён из корзины" };
}

export async function clearCart(userId) {
  await prisma.cartItem.deleteMany({ where: { userId } });
  return { message: "Корзина очищена" };
}
