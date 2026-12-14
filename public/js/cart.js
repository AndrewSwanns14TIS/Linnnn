/** корзина и оформление заказа */
import { apiFetch, formatPrice, getUser } from "./api.js";
import { escapeHtml } from "./ui.js";

const cartBody = document.getElementById("cart-body");
const cartTotal = document.getElementById("cart-total");
const errorBox = document.getElementById("error-box");

let cart = { items: [], total: 0 };

function show(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function hideMessages() {
  errorBox.classList.add("hidden");
  document.getElementById("success-box").classList.add("hidden");
}

function renderCart() {
  cartBody.innerHTML = cart.items
    .map((item) => {
      const unavailable = !item.product.isActive ? " (товар недоступен)" : "";
      return `
        <tr>
          <td><a href="product.html?id=${item.product.id}">${escapeHtml(item.product.name)}</a>${unavailable}</td>
          <td>${formatPrice(item.product.price)}</td>
          <td>
            <input type="number" min="1" value="${item.quantity}" data-id="${item.productId}" class="qty-input" ${item.product.isActive ? "" : "disabled"}>
          </td>
          <td>${formatPrice(item.product.price * item.quantity)}</td>
          <td><button class="btn danger small remove-btn" data-id="${item.productId}" type="button">✕</button></td>
        </tr>
      `;
    })
    .join("");
  cartTotal.textContent = cart.items.length
    ? `Итого: ${formatPrice(cart.total)}`
    : "Корзина пуста";

  for (const input of cartBody.querySelectorAll(".qty-input")) {
    input.addEventListener("change", () => changeQuantity(input));
  }
  for (const button of cartBody.querySelectorAll(".remove-btn")) {
    button.addEventListener("click", () => removeItem(button.dataset.id));
  }
}

async function loadCart() {
  hideMessages();
  try {
    cart = await apiFetch("/cart");
    renderCart();
    const badge = document.getElementById("nav-cart-count");
    badge.textContent = cart.count > 0 ? String(cart.count) : "";
  } catch (error) {
    show(error.message);
  }
}

async function changeQuantity(input) {
  try {
    hideMessages();
    const quantity = Number(input.value);
    if (!Number.isInteger(quantity) || quantity < 1) {
      show("Количество должно быть целым числом не меньше 1");
      await loadCart();
      return;
    }
    await apiFetch(`/cart/items/${input.dataset.id}`, { method: "PUT", body: { quantity } });
    await loadCart();
  } catch (error) {
    show(error.message);
    await loadCart();
  }
}

async function removeItem(productId) {
  try {
    hideMessages();
    await apiFetch(`/cart/items/${productId}`, { method: "DELETE" });
    await loadCart();
  } catch (error) {
    show(error.message);
  }
}

document.getElementById("clear-btn").addEventListener("click", async () => {
  try {
    await apiFetch("/cart", { method: "DELETE" });
    await loadCart();
  } catch (error) {
    show(error.message);
  }
});

document.getElementById("checkout-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessages();
  const successBox = document.getElementById("success-box");
  try {
    if (!getUser()) {
      location.href = "login.html?next=cart.html";
      return;
    }
    if (cart.items.length === 0) {
      show("Корзина пуста — добавьте товары из каталога");
      return;
    }
    const order = await apiFetch("/orders", {
      method: "POST",
      body: {
        address: document.getElementById("address").value.trim(),
        phone: document.getElementById("phone").value.trim(),
      },
    });
    successBox.textContent = `Заказ №${order.id} оформлен! Сумма: ${formatPrice(order.total)}. `;
    successBox.innerHTML += '<a href="orders.html">Мои заказы →</a>';
    successBox.classList.remove("hidden");
    document.getElementById("nav-cart-count").textContent = "";
    await loadCart();
  } catch (error) {
    show(error.message);
  }
});

loadCart();
