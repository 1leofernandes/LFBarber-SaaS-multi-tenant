import type { MemberRole } from "@prisma/client";

/**
 * Quem está fazendo a operação, dentro de qual barbearia.
 * Os services recebem este contexto como parâmetro em vez de ler a sessão,
 * para não dependerem do Next.js.
 */
export type TenantContext = {
  barbershopId: string;
  userId: string;
  role: MemberRole;
  professionalId: string | null;
};
