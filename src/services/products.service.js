import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/ApiError.js";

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

function toProductDto(product) {
  return { ...product, price: Number(product.price) };
}

export const PRODUCT_SORTS = {
  newest: { createdAt: "desc" },
  name: { name: "asc" },
  price_asc: { price: "asc" },
  price_desc: { price: "desc" },
};

/** Каталог с фильтрами: поиск по названию, категория, диапазон цен, сортировка, пагинация */
export async function listProducts({
  search,
  categoryId,
  minPrice,
  maxPrice,
  sort = "newest",
  page = 1,
  limit = 12,
  includeInactive = false,
}) {
  const where = {
    isActive: includeInactive ? undefined : true,
    name: search ? { contains: search, mode: "insensitive" } : undefined,
    categoryId: categoryId ?? undefined,
    price: {
      gte: minPrice ?? undefined,
      lte: maxPrice ?? undefined,
    },
  };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      select: PRODUCT_CARD,
      orderBy: PRODUCT_SORTS[sort] ?? PRODUCT_SORTS.newest,
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return {
    data: products.map(toProductDto),
    meta: { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getProductById(id) {
  const product = await prisma.product.findUnique({
    where: { id },
    select: PRODUCT_CARD,
  });
  if (!product) {
    throw new ApiError(404, "Товар не найден");
  }
  return toProductDto(product);
}

async function requireCategory(categoryId) {
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) {
    throw new ApiError(400, `Категория с id=${categoryId} не существует`);
  }
  return category;
}

export async function createProduct({ name, description, price, stock, categoryId, imageUrl }) {
  await requireCategory(categoryId);
  const product = await prisma.product.create({
    data: {
      name,
      description: description ?? "",
      price,
      stock: stock ?? 0,
      categoryId,
      imageUrl: imageUrl ?? null,
    },
    select: PRODUCT_CARD,
  });
  return toProductDto(product);
}

export async function updateProduct(id, { name, description, price, stock, categoryId, isActive }) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Товар не найден");
  }
  if (categoryId !== undefined) {
    await requireCategory(categoryId);
  }
  const product = await prisma.product.update({
    where: { id },
    data: { name, description, price, stock, categoryId, isActive },
    select: PRODUCT_CARD,
  });
  return toProductDto(product);
}

export async function deleteProduct(id) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Товар не найден");
  }
  await prisma.product.delete({ where: { id } });
  return { id, message: "Товар удалён" };
}

/** Обновление изображения товара; старый файл удаляется из uploads */
export async function setProductImage(id, imageUrl) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    throw new ApiError(404, "Товар не найден");
  }
  const updated = await prisma.product.update({
    where: { id },
    data: { imageUrl },
    select: PRODUCT_CARD,
  });
  return { product: toProductDto(updated), oldImageUrl: product.imageUrl };
}
