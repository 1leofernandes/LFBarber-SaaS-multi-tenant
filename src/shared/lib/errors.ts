// Erro de regra de negócio: a mensagem é mostrada ao usuário.
// Os services lançam AppError; as actions convertem em ActionResult
// com toActionError() (ver src/shared/lib/action-result.ts).

export type AppErrorCode =
  | "APP_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "FORBIDDEN"
  | "VALIDATION";

export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: AppErrorCode = "APP_ERROR",
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function notFound(message = "Registro não encontrado."): AppError {
  return new AppError(message, "NOT_FOUND");
}
