import * as cartService from "../services/cart.service.js";
import { requireInt } from "../utils/validators.js";

function parseProductId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id >= 1 ? id : null;
}

export async function getCart(req, res) {
  res.status(200).json(await cartService.getCart(req.user.id));
}

export async function addItem(req, res) {
  const productId = requireInt(req.body?.productId, "productId", { min: 1, max: 1_000_000 });
  const quantity = requireInt(req.body?.quantity ?? 1, "quantity", { min: 1, max: 100 });
  const item = await cartService.addItem(req.user.id, productId, quantity);
  res.status(201).json(item);
}

export async function setItemQuantity(req, res) {
  const productId = parseProductId(req.params.productId);
  if (!productId) return res.status(404).json({ message: "Товар отсутствует в корзине" });
  const quantity = requireInt(req.body?.quantity, "quantity", { min: 1, max: 100 });
  const item = await cartService.setItemQuantity(req.user.id, productId, quantity);
  res.status(200).json(item);
}

export async function removeItem(req, res) {
  const productId = parseProductId(req.params.productId);
  if (!productId) return res.status(404).json({ message: "Товар отсутствует в корзине" });
  res.status(200).json(await cartService.removeItem(req.user.id, productId));
}

export async function clearCart(req, res) {
  res.status(200).json(await cartService.clearCart(req.user.id));
}
