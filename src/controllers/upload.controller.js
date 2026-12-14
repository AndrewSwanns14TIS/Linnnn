import * as uploadService from "../services/upload.service.js";
import { optionalString } from "../utils/validators.js";
import { ApiError } from "../utils/ApiError.js";

/** загрузка изображения товара (multer уже сохранил файл с безопасным именем) */
export async function uploadImage(req, res) {
  if (!req.file) {
    throw new ApiError(400, "Файл не передан: отправьте изображение в поле image");
  }
  const filename = optionalString(req.file.filename, "имя файла", { max: 100 });
  res.status(201).json(await uploadService.applyProductImage(Number(req.params.id), filename));
}

export async function deleteImage(req, res) {
  res.status(200).json(await uploadService.removeProductImage(Number(req.params.id)));
}
