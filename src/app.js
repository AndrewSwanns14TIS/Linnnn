import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import { env } from "./config/env.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { notFoundHandler, errorHandler } from "./middleware/errors.js";
import { uploadsDir } from "./middleware/upload.js";
import apiRoutes from "./routes/index.js";

/**
 * Фабрика приложения: собрано отдельно от запуска сервера,
 * чтобы Supertest мог поднимать приложение без реального порта.
 */
export function createApp() {
  const app = express();

  app.set("trust proxy", 1); // за обратным прокси Nginx/Render

  // Безопасные HTTP-заголовки; картинки отдаются с чужих доменов, поэтому CORP cross-origin
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

  // CORS: список разрешённых источников из переменной окружения
  app.use(
    cors({
      origin: env.CORS_ORIGINS.includes("*") ? true : env.CORS_ORIGINS,
      credentials: true,
    })
  );

  app.use(express.json({ limit: "1mb" }));

  // Клиентское приложение (HTML/CSS/JS)
  app.use(express.static(path.resolve(process.cwd(), "public")));
  // Загруженные изображения товаров
  app.use("/uploads", express.static(uploadsDir));

  app.use("/api", apiLimiter, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
