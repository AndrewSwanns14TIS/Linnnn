/**
 * Ошибка прикладного уровня с HTTP-статусом.
 * Сервисы бросают её, а централизованный обработчик ошибок превращает в HTTP-ответ.
 */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
