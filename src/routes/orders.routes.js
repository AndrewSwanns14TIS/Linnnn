import { Router } from "express";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import * as ordersController from "../controllers/orders.controller.js";

const router = Router();

router.use(authenticate);
router.post("/", ordersController.create);        // оформление заказа покупателем
router.get("/mine", ordersController.listMine);   // «мои заказы»
router.get("/all", requireAdmin, ordersController.listAll); // все заказы (админ)
router.get("/:id", ordersController.getById);     // владелец или админ
router.patch("/:id/status", requireAdmin, ordersController.updateStatus);

export default router;
