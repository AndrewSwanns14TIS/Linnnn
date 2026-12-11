/**
 * Обёртка над fetch для работы с API.
 * Добавляет JWT из localStorage и обрабатывает 401: очищает сеанс
 * и перенаправляет на страницу входа (требование ТЗ).
 */

const TOKEN_KEY = "shop_token";
const USER_KEY = "shop_user";

/** Маршруты, где 401 — ожидаемый ответ (страница входа сама покажет ошибку) */
const SKIP_REDIRECT = ["/api/auth/login", "/api/auth/register"];

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || "null");
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function redirectToLogin() {
  const page = location.pathname.split("/").pop() || "index.html";
  clearSession();
  location.href = `login.html?next=${encodeURIComponent(page + location.search)}`;
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Вызов API: apiFetch('/products?page=2') или apiFetch('/cart/items', { method: 'POST', body: {...} })
 * formData используется для загрузки файлов (multipart).
 */
export async function apiFetch(path, { method = "GET", body, formData } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const response = await fetch(`/api${path}`, { method, headers, body: payload });

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    const message = data?.message || `Ошибка API (${response.status})`;
    if (response.status === 401 && !SKIP_REDIRECT.includes(path)) {
      redirectToLogin();
      throw new ApiError(401, "Сеанс завершён: войдите заново");
    }
    throw new ApiError(response.status, message);
  }
  return data;
}

/** Формат цены: 189990 -> «189 990 ₸» */
export function formatPrice(value) {
  return `${Number(value).toLocaleString("ru-RU")} ₸`;
}
