import path from "node:path";
import { unlink } from "node:fs/promises";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../utils/ApiError.js";
import { uploadsDir } from "../middleware/upload.js";

/** Имя файла всегда генерирует сервер: hex-строка + проверенное расширение */
const SERVER_GENERATED_NAME = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

function resolveUploadedFile(filename) {
  if (!SERVER_GENERATED_NAME.test(filename)) {
    throw new ApiError(400, "Недопустимое имя файла");
  }
  // path.resolve внутри uploadsDir исключает выход за пределы папки загрузок
  return path.resolve(uploadsDir, filename);
}

async function removeFileIfInsideUploads(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("/uploads/")) return;
  const filename = imageUrl.slice("/uploads/".length);
  if (!SERVER_GENERATED_NAME.test(filename)) return;
  try {
    await unlink(path.resolve(uploadsDir, filename));
  } catch {
    // старого файла может уже не быть — это не ошибка
  }
}

/** Привязать загруженный файл к товару и удалить прежнее изображение с диска */
export async function applyProductImage(productId, filename) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    throw new ApiError(404, "Товар не найден");
  }
  const imageUrl = `/uploads/${filename}`;
  const updated = await prisma.product.update({
    where: { id: productId },
    data: { imageUrl },
  });
  await removeFileIfInsideUploads(product.imageUrl);
  return { id: updated.id, imageUrl };
}

export async function removeProductImage(productId) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    throw new ApiError(404, "Товар не найден");
  }
  if (!product.imageUrl) {
    throw new ApiError(400, "У товара нет изображения");
  }
  await prisma.product.update({ where: { id: productId }, data: { imageUrl: null } });
  await removeFileIfInsideUploads(product.imageUrl);
  return { id: productId, message: "Изображение удалено" };
}
