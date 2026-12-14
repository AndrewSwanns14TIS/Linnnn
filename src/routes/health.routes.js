import { Router } from "express";
import * as healthController from "../controllers/health.controller.js";

const router = Router();

// маршрут проверки состояния: 200 при работающей базе, 503 при недоступной
router.get("/", healthController.health);

export default router;
