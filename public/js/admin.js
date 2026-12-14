/** административная страница: crud товаров, загрузка изображений, категории */
import { apiFetch, formatPrice, getUser } from "./api.js";
import { escapeHtml } from "./ui.js";

const adminPanel = document.getElementById("admin-panel");
const accessDenied = document.getElementById("access-denied");
const errorBox = document.getElementById("error-box");
const successBox = document.getElementById("success-box");
const formCard = document.getElementById("product-form-card");
const productsBody = document.getElementById("products-body");

let categories = [];

function show(message) { errorBox.textContent = message; errorBox.classList.remove("hidden"); }
function notify(message) { successBox.textContent = message; successBox.classList.remove("hidden"); setTimeout(() => successBox.classList.add("hidden"), 3500); }
function hideMessages() { errorBox.classList.add("hidden"); successBox.classList.add("hidden"); }

function fillCategorySelect() {
  const select = document.getElementById("p-category");
  select.innerHTML = categories
    .map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`)
    .join("");
}

async function loadCategories() {
  categories = await apiFetch("/categories");
  fillCategorySelect();
}

async function loadProducts() {
  hideMessages();
  try {
    const result = await apiFetch("/products?includeInactive=true&limit=50&sort=name");
    productsBody.innerHTML = result.data
      .map(
        (product) => `
          <tr>
            <td>${product.id}</td>
            <td><a href="product.html?id=${product.id}">${escapeHtml(product.name)}</a></td>
            <td>${escapeHtml(product.category?.name ?? "—")}</td>
            <td>${formatPrice(product.price)}</td>
            <td>${product.stock}</td>
            <td>${product.isActive ? "✓ виден" : "🚫 скрыт"}</td>
            <td style="display:flex;gap:6px">
              <button class="btn secondary small edit-btn" data-id="${product.id}" type="button">Изменить</button>
              <button class="btn danger small delete-btn" data-id="${product.id}" type="button">Удалить</button>
            </td>
          </tr>
        `
      )
      .join("");
    for (const button of productsBody.querySelectorAll(".edit-btn")) {
      button.addEventListener("click", () => startEdit(Number(button.dataset.id)));
    }
    for (const button of productsBody.querySelectorAll(".delete-btn")) {
      button.addEventListener("click", () => removeProduct(Number(button.dataset.id)));
    }
  } catch (error) {
    show(error.message);
  }
}

function resetForm() {
  document.getElementById("product-id").value = "";
  document.getElementById("p-name").value = "";
  document.getElementById("p-price").value = "";
  document.getElementById("p-stock").value = "0";
  document.getElementById("p-description").value = "";
  document.getElementById("p-active").checked = true;
  document.getElementById("p-image").value = "";
  document.getElementById("form-title").textContent = "Новый товар";
}

function startEdit(id) {
  apiFetch(`/products/${id}`)
    .then((product) => {
      resetForm();
      formCard.classList.remove("hidden");
      document.getElementById("product-id").value = product.id;
      document.getElementById("form-title").textContent = `Редактирование: ${product.name}`;
      document.getElementById("p-name").value = product.name;
      document.getElementById("p-category").value = product.categoryId;
      document.getElementById("p-price").value = product.price;
      document.getElementById("p-stock").value = product.stock;
      document.getElementById("p-description").value = product.description ?? "";
      document.getElementById("p-active").checked = product.isActive;
      formCard.scrollIntoView({ behavior: "smooth" });
    })
    .catch(show);
}

async function removeProduct(id) {
  if (!window.confirm("Удалить товар безвозвратно?")) return;
  try {
    await apiFetch(`/products/${id}`, { method: "DELETE" });
    notify("Товар удалён");
    await loadProducts();
  } catch (error) {
    show(error.message);
  }
}

document.getElementById("new-product-btn").addEventListener("click", () => {
  resetForm();
  formCard.classList.remove("hidden");
});
document.getElementById("cancel-btn").addEventListener("click", () => {
  formCard.classList.add("hidden");
});

document.getElementById("product-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessages();
  const id = document.getElementById("product-id").value;
  const data = {
    name: document.getElementById("p-name").value.trim(),
    categoryId: Number(document.getElementById("p-category").value),
    price: Number(document.getElementById("p-price").value),
    stock: Number(document.getElementById("p-stock").value),
    description: document.getElementById("p-description").value.trim(),
    isActive: document.getElementById("p-active").checked,
  };
  try {
    let product;
    if (id) {
      product = await apiFetch(`/products/${id}`, { method: "PUT", body: data });
    } else {
      product = await apiFetch("/products", { method: "POST", body: data });
    }
    // изображение загружается отдельным multipart-запросом после сохранения товара
    const file = document.getElementById("p-image").files[0];
    if (file) {
      const formData = new FormData();
      formData.append("image", file);
      await apiFetch(`/products/${product.id}/image`, { method: "POST", formData });
    }
    notify(id ? "Товар обновлён" : "Товар создан");
    formCard.classList.add("hidden");
    await loadProducts();
  } catch (error) {
    show(error.message);
  }
});

document.getElementById("category-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = document.getElementById("category-name");
  try {
    await apiFetch("/categories", { method: "POST", body: { name: input.value.trim() } });
    input.value = "";
    notify("Категория добавлена");
    await loadCategories();
  } catch (error) {
    show(error.message);
  }
});

async function init() {
  const user = getUser();
  if (!user || user.role !== "ADMIN") {
    accessDenied.classList.remove("hidden");
    return;
  }
  adminPanel.classList.remove("hidden");
  await loadCategories();
  await loadProducts();
}

init();
