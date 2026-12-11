/** Каталог: фильтры (поиск, категория, цена, сортировка) и пагинация */
import { apiFetch, formatPrice } from "./api.js";
import { escapeHtml } from "./ui.js";

const state = { page: 1, pages: 1 };

const grid = document.getElementById("products-grid");
const pagination = document.getElementById("pagination");
const emptyBox = document.getElementById("empty-box");
const errorBox = document.getElementById("error-box");

function show(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

async function loadCategories() {
  const categories = await apiFetch("/categories");
  const select = document.getElementById("f-category");
  for (const category of categories) {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = `${category.name} (${category.productsCount})`;
    select.appendChild(option);
  }
}

function productCard(product) {
  const image = product.imageUrl
    ? `<img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}" loading="lazy">`
    : `<div class="image-placeholder">📦</div>`;
  const stock = product.stock > 0 ? `В наличии: ${product.stock} шт.` : "Нет в наличии";
  const disabled = product.stock === 0 ? "disabled" : "";
  return `
    <article class="product-card">
      <a class="image-link" href="product.html?id=${product.id}">${image}</a>
      <div class="info">
        <span class="category">${escapeHtml(product.category?.name ?? "")}</span>
        <a class="name" href="product.html?id=${product.id}">${escapeHtml(product.name)}</a>
        <span class="price">${formatPrice(product.price)}</span>
        <span class="stock">${stock}</span>
      </div>
      <div class="actions">
        <button class="btn add-to-cart" data-id="${product.id}" ${disabled} type="button">
          В корзину
        </button>
      </div>
    </article>
  `;
}

function buildQuery() {
  const params = new URLSearchParams();
  const search = document.getElementById("f-search").value.trim();
  const category = document.getElementById("f-category").value;
  const min = document.getElementById("f-min").value;
  const max = document.getElementById("f-max").value;
  const sort = document.getElementById("f-sort").value;
  if (search) params.set("search", search);
  if (category) params.set("categoryId", category);
  if (min) params.set("minPrice", min);
  if (max) params.set("maxPrice", max);
  if (sort) params.set("sort", sort);
  params.set("page", String(state.page));
  params.set("limit", "12");
  return params.toString();
}

async function loadProducts() {
  errorBox.classList.add("hidden");
  grid.innerHTML = "";
  emptyBox.classList.add("hidden");
  try {
    const result = await apiFetch(`/products?${buildQuery()}`);
    state.pages = result.meta.pages;
    grid.innerHTML = result.data.map(productCard).join("");
    emptyBox.classList.toggle("hidden", result.data.length > 0);
    renderPagination();
    for (const button of grid.querySelectorAll(".add-to-cart")) {
      button.addEventListener("click", () => addToCart(button.dataset.id));
    }
  } catch (error) {
    show(error.message);
  }
}

function renderPagination() {
  pagination.innerHTML = "";
  for (let page = 1; page <= state.pages; page += 1) {
    const button = document.createElement("button");
    button.className = `btn small ${page === state.page ? "" : "secondary"}`;
    button.textContent = String(page);
    button.addEventListener("click", () => {
      state.page = page;
      loadProducts();
      window.scrollTo({ top: 0 });
    });
    pagination.appendChild(button);
  }
}

async function addToCart(productId) {
  try {
    await apiFetch("/cart/items", { method: "POST", body: { productId, quantity: 1 } });
    const badge = document.getElementById("nav-cart-count");
    badge.textContent = String((Number(badge.textContent) || 0) + 1);
    buttonFlash(productId);
  } catch (error) {
    show(error.message);
  }
}

function buttonFlash(productId) {
  const button = grid.querySelector(`.add-to-cart[data-id="${productId}"]`);
  if (button) {
    button.textContent = "Добавлено ✓";
    setTimeout(() => {
      button.textContent = "В корзину";
    }, 1200);
  }
}

document.getElementById("apply-btn").addEventListener("click", () => {
  state.page = 1;
  loadProducts();
});
document.getElementById("reset-btn").addEventListener("click", () => {
  for (const id of ["f-search", "f-min", "f-max"]) document.getElementById(id).value = "";
  document.getElementById("f-category").value = "";
  document.getElementById("f-sort").value = "newest";
  state.page = 1;
  loadProducts();
});
for (const id of ["f-search", "f-min", "f-max", "f-category", "f-sort"]) {
  document.getElementById(id).addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      state.page = 1;
      loadProducts();
    }
  });
}

loadCategories().catch(show);
loadProducts();
