import * as categoriesService from "../services/categories.service.js";
import { requireString, requireInt } from "../utils/validators.js";

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id >= 1 ? id : null;
}

export async function list(_req, res) {
  const categories = await categoriesService.listCategories();
  res.status(200).json(categories.map((c) => ({ id: c.id, name: c.name, productsCount: c._count.products })));
}

export async function create(req, res) {
  const name = requireString(req.body?.name, "название категории", { max: 100 });
  res.status(201).json(await categoriesService.createCategory({ name }));
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Категория не найдена" });
  const name = requireString(req.body?.name, "название категории", { max: 100 });
  res.status(200).json(await categoriesService.updateCategory(id, { name }));
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Категория не найдена" });
  res.status(200).json(await categoriesService.deleteCategory(id));
}
