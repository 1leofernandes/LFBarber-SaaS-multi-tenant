// Formato padrão de retorno de toda Server Action.
// Substitui os vários `type ActionResult` repetidos nas actions antigas.

import { ZodError } from "zod";
// TODO(etapa 1): trocar para "@/shared/lib/logger" quando o logger for movido.
import { type LogCtx, log } from "@/lib/logger";
import { AppError } from "./errors";

export type ActionSuccess<T = undefined> = {
  success: true;
  message?: string;
  data?: T;
};

export type ActionFailure = {
  success: false;
  error: string;
};

export type ActionResult<T = undefined> = ActionSuccess<T> | ActionFailure;

/**
 * Converte qualquer erro em ActionFailure.
 * - AppError  → mensagem do próprio erro (regra de negócio)
 * - ZodError  → primeira mensagem de validação
 * - outros    → mensagem genérica + log (erro inesperado)
 */
export function toActionError(
  err: unknown,
  ctx?: LogCtx,
): ActionFailure {
  if (err instanceof AppError) {
    return { success: false, error: err.message };
  }
  if (err instanceof ZodError) {
    return {
      success: false,
      error: err.issues[0]?.message ?? "Dados inválidos.",
    };
  }
  log.error("erro inesperado em action", ctx, err);
  return { success: false, error: "Algo deu errado. Tente novamente." };
}
