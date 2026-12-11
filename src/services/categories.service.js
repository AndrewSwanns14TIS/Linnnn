import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/ApiError.js";

export async function listCategories() {
  return prisma.category.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });
}

export async function createCategory({ name }) {
  return prisma.category.create({ data: { name } });
}

export async function updateCategory(id, { name }) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Категория не найдена");
  }
  return prisma.category.update({ where: { id }, data: { name } });
}

export async function deleteCategory(id) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Категория не найдена");
  }
  const productsCount = await prisma.product.count({ where: { categoryId: id } });
  if (productsCount > 0) {
    throw new ApiError(400, `Нельзя удалить категорию: в ней ${productsCount} товаров`);
  }
  await prisma.category.delete({ where: { id } });
  return { id, message: "Категория удалена" };
}
