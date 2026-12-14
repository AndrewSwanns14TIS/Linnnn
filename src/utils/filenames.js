import { randomBytes } from "node:crypto";

/** допустимые типы изображений и их расширения */
export const ALLOWED_IMAGE_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

/**
 * безопасное имя файла: случайные 32 байта hex + расширение из проверенного mime-типа.
 * имя пользователя никогда не используется в пути — защита от path traversal и конфликтов имён.
 */
export function buildSafeImageName(mimetype) {
  const ext = ALLOWED_IMAGE_TYPES[mimetype];
  if (!ext) {
    throw new Error(`Недопустимый MIME-тип изображения: ${mimetype}`);
  }
  return `${randomBytes(16).toString("hex")}${ext}`;
}
