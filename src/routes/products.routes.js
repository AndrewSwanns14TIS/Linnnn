import { Router } from "express";
import { authenticate, authenticateOptional, requireAdmin } from "../middleware/auth.js";
import { productImageUpload } from "../middleware/upload.js";
import * as productsController from "../controllers/products.controller.js";
import * as uploadController from "../controllers/upload.controller.js";

const router = Router();

// каталог доступен всем; скрытые товары видит только администратор
router.get("/", authenticateOptional, productsController.list);
router.get("/:id", productsController.getById);

// управление товарами — только администратор
router.post("/", authenticate, requireAdmin, productsController.create);
router.put("/:id", authenticate, requireAdmin, productsController.update);
router.delete("/:id", authenticate, requireAdmin, productsController.remove);

// загрузка и удаление изображения товара — только администратор
router.post(
  "/:id/image",
  authenticate,
  requireAdmin,
  productImageUpload.single("image"),
  uploadController.uploadImage
);
router.delete("/:id/image", authenticate, requireAdmin, uploadController.deleteImage);

export default router;
