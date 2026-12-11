/** «Мои заказы»: список заказов пользователя с составом и статусами */
import { apiFetch, formatPrice } from "./api.js";
import { escapeHtml } from "./ui.js";

const ordersBox = document.getElementById("orders-box");
const emptyBox = document.getElementById("empty-box");
const errorBox = document.getElementById("error-box");

const STATUS_LABELS = {
  NEW: "Новый",
  PAID: "Оплачен",
  SHIPPED: "Отправлен",
  DELIVERED: "Доставлен",
  CANCELLED: "Отменён",
};

function show(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function renderOrder(order) {
  const rows = order.items
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(item.product?.name ?? "товар удалён")}</td>
          <td>${item.quantity} × ${formatPrice(item.unitPrice)}</td>
          <td>${formatPrice(item.quantity * item.unitPrice)}</td>
        </tr>
      `
    )
    .join("");
  return `
    <article class="card order-card">
      <div class="order-header">
        <strong>Заказ №${order.id}</strong>
        <span class="status status-${order.status}">${STATUS_LABELS[order.status] ?? order.status}</span>
        <span>${new Date(order.createdAt).toLocaleString("ru-RU")}</span>
        <span class="order-total">${formatPrice(order.total)}</span>
      </div>
      <p style="color:var(--muted);font-size:0.9rem">
        Доставка: ${escapeHtml(order.address)} · тел. ${escapeHtml(order.phone)}
      </p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Товар</th><th>Кол-во × цена</th><th>Сумма</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </article>
  `;
}

async function loadOrders() {
  try {
    const orders = await apiFetch("/orders/mine");
    ordersBox.innerHTML = orders.map(renderOrder).join("");
    emptyBox.classList.toggle("hidden", orders.length > 0);
  } catch (error) {
    show(error.message);
  }
}

loadOrders();
