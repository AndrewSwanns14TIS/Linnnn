/** ошибка прикладного уровня с http-статусом; сервисы бросают её, обработчик превращает в http-ответ. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
