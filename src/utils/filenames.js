import { randomBytes } from "node:crypto";

/** Допустимые типы изображений и их расширения */
export const ALLOWED_IMAGE_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

/**
 * Безопасное имя файла: имя генерируется случайно (32 байта hex),
 * расширение выводится из проверенного MIME-типа. Оригинальное имя файла
 * пользователя НИКОГДА не используется в пути — это защищает от path traversal
 * и конфликтов имён.
 */
export function buildSafeImageName(mimetype) {
  const ext = ALLOWED_IMAGE_TYPES[mimetype];
  if (!ext) {
    throw new Error(`Недопустимый MIME-тип изображения: ${mimetype}`);
  }
  return `${randomBytes(16).toString("hex")}${ext}`;
}
