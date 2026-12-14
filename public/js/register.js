/** страница регистрации: создаёт аккаунт и сразу выполняет вход */
import { apiFetch, saveSession } from "./api.js";

const form = document.getElementById("register-form");
const errorBox = document.getElementById("error-box");

if (localStorage.getItem("shop_token")) {
  location.href = "index.html";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.classList.add("hidden");

  const password = document.getElementById("password").value;
  if (password !== document.getElementById("password2").value) {
    errorBox.textContent = "Пароли не совпадают";
    errorBox.classList.remove("hidden");
    return;
  }

  try {
    const result = await apiFetch("/auth/register", {
      method: "POST",
      body: {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        password,
      },
    });
    saveSession(result.token, result.user);
    location.href = "index.html";
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.classList.remove("hidden");
  }
});
