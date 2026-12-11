/** Модульные тесты безопасного именования загружаемых изображений */
import { buildSafeImageName, ALLOWED_IMAGE_TYPES } from "../../src/utils/filenames.js";

describe("buildSafeImageName", () => {
  test("формирует безопасное имя: hex + расширение из проверенного MIME", () => {
    const name = buildSafeImageName("image/png");
    expect(name).toMatch(/^[a-f0-9]{32}\.png$/);
  });

  test("JPEG сохраняется как .jpg, WebP как .webp", () => {
    expect(buildSafeImageName("image/jpeg")).toMatch(/\.jpg$/);
    expect(buildSafeImageName("image/webp")).toMatch(/\.webp$/);
  });

  test("оригинальное имя файла не используется вовсе", () => {
    // путь передаётся только через MIME-тип; имя из пользовательского ввода не попадает на диск
    const name = buildSafeImageName("image/png");
    expect(name.startsWith("exec(")).toBe(false);
    expect(name).not.toContain("..");
    expect(name).not.toContain("/");
  });

  test("бросает ошибку для недопустимого MIME-типа", () => {
    expect(() => buildSafeImageName("application/zip")).toThrow();
    expect(() => buildSafeImageName("../../etc/passwd")).toThrow();
  });

  test("в списке допустимых типов только три формата изображений", () => {
    expect(Object.keys(ALLOWED_IMAGE_TYPES).sort()).toEqual([
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
  });
});
