import * as productsService from "../services/products.service.js";
import {
  requireString,
  requirePositiveNumber,
  requireInt,
  optionalString,
} from "../utils/validators.js";

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) {
    return null;
  }
  return id;
}

export async function list(req, res) {
  const { search, categoryId, minPrice, maxPrice, sort, page, limit, includeInactive } = req.query;

  let parsedCategory;
  if (categoryId !== undefined && categoryId !== "") {
    parsedCategory = requireInt(categoryId, "categoryId", { min: 1, max: 1_000_000 });
  }
  let parsedMin;
  if (minPrice !== undefined && minPrice !== "") {
    parsedMin = Number(minPrice);
    requirePositiveNumber(parsedMin, "minPrice", { max: 10_000_000 });
  }
  let parsedMax;
  if (maxPrice !== undefined && maxPrice !== "") {
    parsedMax = Number(maxPrice);
    requirePositiveNumber(parsedMax, "maxPrice", { max: 10_000_000 });
  }

  const result = await productsService.listProducts({
    search: optionalString(search, "search", { max: 100 }),
    categoryId: parsedCategory,
    minPrice: parsedMin,
    maxPrice: parsedMax,
    sort: sort ?? "newest",
    page: page ? requireInt(page, "page", { min: 1, max: 10_000 }) : 1,
    limit: limit ? requireInt(limit, "limit", { min: 1, max: 50 }) : 12,
    // Полный список (включая скрытые товары) видит только администратор
    includeInactive:
      includeInactive === "true" && req.user?.role === "ADMIN",
  });
  res.status(200).json(result);
}

export async function getById(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Товар не найден" });
  res.status(200).json(await productsService.getProductById(id));
}

export async function create(req, res) {
  const data = {
    name: requireString(req.body?.name, "название", { max: 200 }),
    description: optionalString(req.body?.description, "описание") ?? "",
    price: requirePositiveNumber(req.body?.price, "цена"),
    stock: requireInt(req.body?.stock ?? 0, "остаток", { min: 0, max: 100_000 }),
    categoryId: requireInt(req.body?.categoryId, "категория", { min: 1, max: 1_000_000 }),
  };
  const product = await productsService.createProduct(data);
  res.status(201).json(product);
}

export async function update(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Товар не найден" });
  const body = req.body ?? {};
  const data = {
    name: body.name !== undefined ? requireString(body.name, "название", { max: 200 }) : undefined,
    description: optionalString(body.description, "описание"),
    price: body.price !== undefined ? requirePositiveNumber(body.price, "цена") : undefined,
    stock: body.stock !== undefined ? requireInt(body.stock, "остаток", { min: 0, max: 100_000 }) : undefined,
    categoryId: body.categoryId !== undefined
      ? requireInt(body.categoryId, "категория", { min: 1, max: 1_000_000 })
      : undefined,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
  };
  const product = await productsService.updateProduct(id, data);
  res.status(200).json(product);
}

export async function remove(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(404).json({ message: "Товар не найден" });
  res.status(200).json(await productsService.deleteProduct(id));
}
