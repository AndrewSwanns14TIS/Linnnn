import { Router } from "express";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import * as categoriesController from "../controllers/categories.controller.js";

const router = Router();

// список категорий нужен для фильтров каталога — доступен всем
router.get("/", categoriesController.list);

// управление категориями — только администратор
router.post("/", authenticate, requireAdmin, categoriesController.create);
router.put("/:id", authenticate, requireAdmin, categoriesController.update);
router.delete("/:id", authenticate, requireAdmin, categoriesController.remove);

export default router;
