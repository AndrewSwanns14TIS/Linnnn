import { Router } from "express";
import { authLimiter } from "../middleware/rateLimit.js";
import { authenticate } from "../middleware/auth.js";
import * as authController from "../controllers/auth.controller.js";

const router = Router();

// Вход и регистрация ограничены строгим rate limit (защита от подбора паролей)
router.post("/register", authLimiter, authController.register);
router.post("/login", authLimiter, authController.login);
router.get("/me", authenticate, authController.me);

export default router;
