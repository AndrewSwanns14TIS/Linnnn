/** карточка товара: подробное описание и добавление в корзину */
import { apiFetch, formatPrice, getToken } from "./api.js";
import { escapeHtml } from "./ui.js";

const productBox = document.getElementById("product-box");
const errorBox = document.getElementById("error-box");

const productId = new URLSearchParams(location.search).get("id");

function show(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function render(product) {
  const image = product.imageUrl
    ? `<img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}">`
    : `<div class="image-placeholder" style="min-height:260px">📦</div>`;
  const inStock = product.stock > 0;
  const maxQty = Math.min(product.stock, 10);
  productBox.innerHTML = `
    ${image}
    <div>
      <span class="category">${escapeHtml(product.category?.name ?? "")}</span>
      <h1>${escapeHtml(product.name)}</h1>
      <p>${escapeHtml(product.description || "Описание не заполнено")}</p>
      <p class="price" style="font-size:1.5rem;font-weight:700;color:var(--primary)">
        ${formatPrice(product.price)}
      </p>
      <p class="stock">${inStock ? `В наличии: ${product.stock} шт.` : "Нет в наличии"}</p>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <label for="qty">Количество:</label>
        <input id="qty" type="number" min="1" max="${maxQty}" value="1" style="width:70px;padding:8px;border:1px solid var(--border);border-radius:8px" ${inStock ? "" : "disabled"}>
        <button class="btn" id="add-btn" type="button" ${inStock ? "" : "disabled"}>Добавить в корзину</button>
      </div>
      <p class="hidden" id="added-msg" style="color:var(--success)">✓ Товар добавлен в корзину</p>
    </div>
  `;
  productBox.classList.remove("hidden");

  document.getElementById("add-btn").addEventListener("click", async () => {
    if (!getToken()) {
      // на страницу входа с возвратом обратно к товару
      location.href = `login.html?next=${encodeURIComponent(`product.html?id=${product.id}`)}`;
      return;
    }
    const quantity = Number(document.getElementById("qty").value) || 1;
    try {
      await apiFetch("/cart/items", { method: "POST", body: { productId: product.id, quantity } });
      document.getElementById("added-msg").classList.remove("hidden");
      const badge = document.getElementById("nav-cart-count");
      badge.textContent = String((Number(badge.textContent) || 0) + quantity);
    } catch (error) {
      show(error.message);
    }
  });
}

async function load() {
  if (!productId) {
    show("Товар не выбран: укажите id в адресе страницы");
    return;
  }
  try {
    render(await apiFetch(`/products/${productId}`));
  } catch (error) {
    show(error.status === 404 ? "Товар не найден" : error.message);
  }
}

load();
