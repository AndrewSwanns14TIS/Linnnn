/** модульные тесты сервиса аутентификации (мок prisma, реальные bcrypt и jwt) */
import { jest } from "@jest/globals";
import bcrypt from "bcryptjs";
import { prismaMock } from "../helpers/prisma-mock.js";

const authService = await import("../../src/services/auth.service.js");
const { ApiError } = await import("../../src/utils/ApiError.js");

describe("auth.service: register", () => {
  const input = { email: "Test@Shop.kz", password: "secret123", name: "Айдана" };

  test("хеширует пароль и создаёт пользователя с нормализованным email", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation(async ({ data }) => ({
      id: 1,
      ...data,
      role: "CUSTOMER",
      createdAt: new Date(),
    }));

    const result = await authService.register(input);

    expect(prismaMock.user.create).toHaveBeenCalledTimes(1);
    const data = prismaMock.user.create.mock.calls[0][0].data;
    expect(data.email).toBe("test@shop.kz");
    expect(data.passwordHash).not.toBe("secret123");
    const hashMatches = await bcrypt.compare("secret123", data.passwordHash);
    expect(hashMatches).toBe(true);
    expect(result.token).toBeDefined();
  });

  test("ответ не содержит хеш пароля", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation(async ({ data }) => ({
      id: 2,
      ...data,
      role: "CUSTOMER",
      createdAt: new Date(),
    }));

    const result = await authService.register(input);
    expect(result.user).not.toHaveProperty("passwordHash");
    expect(result.user.email).toBe("test@shop.kz");
  });

  test("бросает 409, если email уже зарегистрирован", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 5, email: "test@shop.kz" });

    await expect(authService.register(input)).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining("уже зарегистрирован"),
    });
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });
});

describe("auth.service: login", () => {
  const passwordHash = bcrypt.hashSync("secret123", 10);
  const dbUser = {
    id: 7,
    email: "user@shop.kz",
    passwordHash,
    name: "Покупатель",
    role: "CUSTOMER",
    createdAt: new Date(),
  };

  test("возвращает токен и пользователя при верных учетных данных", async () => {
    prismaMock.user.findUnique.mockResolvedValue(dbUser);
    const result = await authService.login({ email: "USER@shop.kz", password: "secret123" });
    expect(result.token).toBeDefined();
    expect(result.user.id).toBe(7);
    expect(result.user).not.toHaveProperty("passwordHash");
  });

  test("бросает 401 при неверном пароле", async () => {
    prismaMock.user.findUnique.mockResolvedValue(dbUser);
    await expect(
      authService.login({ email: "user@shop.kz", password: "wrong" })
    ).rejects.toMatchObject({ status: 401 });
  });

  test("бросает 401 для неизвестного email (не раскрывая существование)", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const promise = authService.login({ email: "ghost@shop.kz", password: "whatever" });
    await expect(promise).rejects.toMatchObject({ status: 401, message: "Неверный email или пароль" });
  });
});

describe("auth.service: getMe", () => {
  test("возвращает публичные данные пользователя", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 3,
      email: "me@shop.kz",
      passwordHash: "hash",
      name: "Я",
      role: "ADMIN",
      createdAt: new Date(),
    });
    const user = await authService.getMe(3);
    expect(user.role).toBe("ADMIN");
    expect(user).not.toHaveProperty("passwordHash");
  });

  test("бросает 401, если пользователь удалён из базы", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(authService.getMe(999)).rejects.toBeInstanceOf(ApiError);
  });
});
