import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import * as cartController from "../controllers/cart.controller.js";

const router = Router();

// Корзина хранится на сервере и привязана к пользователю
router.use(authenticate);
router.get("/", cartController.getCart);
router.post("/items", cartController.addItem);
router.put("/items/:productId", cartController.setItemQuantity);
router.delete("/items/:productId", cartController.removeItem);
router.delete("/", cartController.clearCart);

export default router;
