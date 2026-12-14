import * as ordersService from "../services/orders.service.js";
import { requireString, requireEnum, requirePhone } from "../utils/validators.js";

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id >= 1 ? id : null;
}

/** оформление заказа: адрес и телефон обязательны */
export async function create(req, res) {
  const address = requireString(req.body?.address, "адрес доставки", { max: 300 });
  const phone = requirePhone(req.body?.phone);
  const order = await ordersService.createOrderFromCart(req.user.id, { address, phone });
  res.status(201).json(order);
}

export async function listMine(req, res) {
  res.status(200).json(await ordersService.listUserOrders(req.user.id));
}

export async function getById(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Заказ не найден" });
  const order = await ordersService.getOrderById(req.user.id, id, {
    isAdmin: req.user.role === "ADMIN",
  });
  res.status(200).json(order);
}

/** администратор меняет статус заказа */
export async function updateStatus(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Заказ не найден" });
  const status = requireEnum(req.body?.status, "статус", ordersService.ORDER_STATUSES);
  res.status(200).json(await ordersService.updateOrderStatus(id, status));
}

/** администратор смотрит все заказы магазина */
export async function listAll(_req, res) {
  res.status(200).json(await ordersService.listAllOrders());
}
