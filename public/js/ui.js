/**
 * Общее поведение для всех страниц: состояние пользователя в шапке,
 * активная ссылка навигации, счётчик корзины, выход из сеанса.
 */
import { apiFetch, getUser, clearSession } from "./api.js";

function renderHeader() {
  const user = getUser();
  const authArea = document.getElementById("auth-area");
  if (!authArea) return;

  const cartCount = document.getElementById("nav-cart-count");
  const adminLink = document.getElementById("nav-admin-link");

  if (user) {
    authArea.innerHTML = `
      <span class="user-name">${escapeHtml(user.name)}</span>
      <button class="btn secondary small" id="logout-btn" type="button">Выйти</button>
    `;
    document.getElementById("logout-btn").addEventListener("click", () => {
      // Выход: сеанс завершается, токен удаляется на клиенте
      clearSession();
      location.href = "index.html";
    });
    if (adminLink) adminLink.classList.toggle("hidden", user.role !== "ADMIN");
    updateCartCount();
  } else {
    authArea.innerHTML = `
      <a href="login.html">Вход</a>
      <a href="register.html" class="btn small">Регистрация</a>
    `;
    if (cartCount) cartCount.textContent = "";
  }
}

async function updateCartCount() {
  const cartCount = document.getElementById("nav-cart-count");
  if (!cartCount) return;
  try {
    const cart = await apiFetch("/cart");
    cartCount.textContent = cart.count > 0 ? String(cart.count) : "";
  } catch {
    cartCount.textContent = "";
  }
}

function markActiveLink() {
  const page = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav a[data-page]").forEach((link) => {
    link.classList.toggle("active", link.dataset.page === page);
  });
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
}

document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  markActiveLink();
});
