import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import { env } from "./config/env.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { notFoundHandler, errorHandler } from "./middleware/errors.js";
import { uploadsDir } from "./middleware/upload.js";
import apiRoutes from "./routes/index.js";

/** фабрика приложения: отдельно от запуска сервера, чтобы supertest работал без реального порта. */
export function createApp() {
  const app = express();

  app.set("trust proxy", 1); // за обратным прокси nginx/render

  // безопасные http-заголовки; картинки приходят с чужих доменов, поэтому corp cross-origin
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

  // cors: разрешённые источники из переменной окружения
  app.use(
    cors({
      origin: env.CORS_ORIGINS.includes("*") ? true : env.CORS_ORIGINS,
      credentials: true,
    })
  );

  app.use(express.json({ limit: "1mb" }));

  // клиентское приложение (html/css/js)
  app.use(express.static(path.resolve(process.cwd(), "public")));
  // загруженные изображения товаров
  app.use("/uploads", express.static(uploadsDir));

  app.use("/api", apiLimiter, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
