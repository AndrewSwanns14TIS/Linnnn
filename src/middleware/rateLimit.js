import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const windowMs = env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;

const skipInTest = () => env.isTest;

/** общий лимитер api: защита от перебора и dos */
export const apiLimiter = rateLimit({
  windowMs,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: skipInTest,
  message: { message: "Слишком много запросов, попробуйте позже" },
});

/** строгий лимитер входа и регистрации: защита от подбора паролей */
export const authLimiter = rateLimit({
  windowMs,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: skipInTest,
  message: { message: "Слишком много попыток входа, попробуйте позже" },
});
