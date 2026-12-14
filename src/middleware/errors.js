import { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/ApiError.js";

/** 404 для несуществующих маршрутов (после всех роутеров) */
export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Маршрут ${req.method} ${req.path} не найден` });
}

/** централизованный обработчик ошибок: единственное место, где ошибки становятся http-ответами */
export function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ message: err.message });
  }

  // ошибки загрузки файлов (multer)
  if (err?.name === "MulterError") {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Файл слишком большой: превышен допустимый размер изображения"
        : `Ошибка загрузки файла: ${err.code}`;
    return res.status(400).json({ message });
  }

  // известные ошибки prisma: нарушение уникальности и «запись не найдена»
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({ message: "Запись с такими данными уже существует" });
    }
    if (err.code === "P2025") {
      return res.status(404).json({ message: "Запись не найдена" });
    }
  }

  // некорректный json в теле запроса
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Некорректный JSON в теле запроса" });
  }

  console.error(`[error] ${req.method} ${req.path}:`, err);
  return res.status(500).json({ message: "Внутренняя ошибка сервера" });
}
