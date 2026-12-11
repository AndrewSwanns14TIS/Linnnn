import multer from "multer";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { env } from "../config/env.js";
import { ALLOWED_IMAGE_TYPES, buildSafeImageName } from "../utils/filenames.js";
import { ApiError } from "../utils/ApiError.js";

/** Абсолютный путь к папке загрузок (создаётся при старте) */
export const uploadsDir = path.resolve(process.cwd(), env.UPLOAD_DIR);

mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  // Имя файла всегда генерируется сервером — оригинальное имя не используется
  filename: (_req, file, cb) => {
    try {
      cb(null, buildSafeImageName(file.mimetype));
    } catch (error) {
      cb(error);
    }
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const extByMime = ALLOWED_IMAGE_TYPES[file.mimetype];
  if (!extByMime) {
    return cb(new ApiError(400, "Допустимы только изображения JPEG, PNG или WebP"));
  }
  // Расширение должно соответствовать содержимому (защита от переименованного файла)
  if (![".jpeg", ".jpg", ".png", ".webp"].includes(ext) ||
      (ext === ".jpeg" ? ".jpg" : ext) !== extByMime) {
    return cb(new ApiError(400, "Расширение файла не соответствует его типу"));
  }
  cb(null, true);
};

/** Приём изображения товара: только картинки, ограничение размера, безопасное имя */
export const productImageUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.MAX_IMAGE_SIZE_MB * 1024 * 1024 },
});
