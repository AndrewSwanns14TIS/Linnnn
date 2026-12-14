/** страница входа: сохраняет токен в localstorage и возвращает на исходную страницу */
import { apiFetch, saveSession } from "./api.js";

const form = document.getElementById("login-form");
const errorBox = document.getElementById("error-box");

// уже вошедший пользователь — на каталог
if (localStorage.getItem("shop_token")) {
  location.href = "index.html";
}

const params = new URLSearchParams(location.search);
const next = params.get("next") || "index.html";

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.classList.add("hidden");
  try {
    const result = await apiFetch("/auth/login", {
      method: "POST",
      body: {
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value,
      },
    });
    saveSession(result.token, result.user);
    location.href = next;
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.remove("hidden");
  }
});
