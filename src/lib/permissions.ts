// ============================================================
// LIVO — Central de Permissões (RBAC)
// Resolve o "crachá" da pessoa logada e aplica as regras de acesso
// ============================================================

import type { Prisma } from "@prisma/client";
import { LoginPermission, MemberRole, PlanStatus } from "@prisma/client";
import { redirect } from "next/navigation";
// src/lib/permissions.ts
import { auth } from "@/auth";
import { db } from "@/lib/db";

export type MembershipContext = {
  membershipId: string;
  userId: string;
  role: MemberRole;
  loginProfile: LoginPermission;
  barbershopId: string;
  professionalId: string | null;
};

async function isSuperadminUser(userId: string): Promise<boolean> {
  const u = await db.user.findUnique({
    where: { id: userId },
    select: { isSuperadmin: true },
  });
  return !!u?.isSuperadmin;
}

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

export async function getCurrentMembership(): Promise<MembershipContext | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const membership = await db.membership.findFirst({
    where: { userId, isActive: true },
  });
  if (!membership) return null;

  return {
    membershipId: membership.id,
    userId: membership.userId,
    role: membership.role,
    loginProfile: membership.loginProfile,
    barbershopId: membership.barbershopId,
    professionalId: membership.professionalId,
  };
}

export async function requireMembership(): Promise<MembershipContext> {
  // Distingue dois casos antes tratados como o mesmo redirect para /login:
  // - sem sessao (nao logado) -> /login
  // - logado porem sem membership (barbearia ainda nao montada) -> /onboarding
  // Antes ambos caiam em /login, gerando loop /dashboard <-> /login para quem
  // estava logado sem barbearia. Roda em Node (le o banco), nunca no Edge.
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (await isSuperadminUser(session.user.id)) {
    redirect("/superadmin");
  }

  const m = await getCurrentMembership();
  if (!m) redirect("/onboarding");

  if (m.role === MemberRole.client) {
    redirect("/conta");
  }

  return m;
}

export async function requireRole(
  roles: MemberRole | MemberRole[],
): Promise<MembershipContext> {
  const m = await requireMembershipWithBilling();
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!allowed.includes(m.role)) {
    redirect("/dashboard");
  }
  return m;
}

// ── Verificação de billing ────────────────────────────────────────────────────

export async function checkBillingAccess(barbershopId: string): Promise<void> {
  if (!barbershopId) return;

  const barbershop = await db.barbershop.findUnique({
    where: { id: barbershopId },
    select: { planStatus: true, trialEndsAt: true },
  });

  if (!barbershop) redirect("/login");

  // Lifetime — nunca bloqueia
  if (barbershop.planStatus === PlanStatus.lifetime) return;

  // Assinatura ativa — deixa passar
  if (barbershop.planStatus === PlanStatus.active) return;

  // Trial — verifica se ainda está válido
  if (barbershop.planStatus === PlanStatus.trial) {
    if (!barbershop.trialEndsAt) return; // sem data = trial indefinido
    if (new Date() < new Date(barbershop.trialEndsAt)) return; // ainda no prazo
  }

  // Trial expirado → tela de assinatura
  if (barbershop.planStatus === PlanStatus.trial) {
    redirect("/dashboard/assinar");
  }

  // Suspenso ou cancelado → tela de recuperação financeira
  if (
    barbershop.planStatus === PlanStatus.suspended ||
    barbershop.planStatus === PlanStatus.cancelled
  ) {
    redirect("/dashboard/suspenso");
  }

  // Fallback para qualquer estado desconhecido
  redirect("/dashboard/assinar");
}

export async function requireMembershipWithBilling(): Promise<MembershipContext> {
  const m = await requireMembership();
  await checkBillingAccess(m.barbershopId);
  return m;
}

// ── Helpers de papel ──────────────────────────────────────────────────────────

export function isAdmin(m: MembershipContext) {
  return m.role === MemberRole.admin;
}

/** @deprecated use isAdmin */
export function isOwner(m: MembershipContext) {
  return isAdmin(m);
}

export function canSeeAllClients(m: MembershipContext) {
  return m.role === MemberRole.admin;
}

export function clientScope(m: MembershipContext): Prisma.ClientWhereInput {
  if (canSeeAllClients(m)) {
    return { barbershopId: m.barbershopId };
  }
  return {
    barbershopId: m.barbershopId,
    appointments: { some: { professionalId: m.professionalId ?? "__none__" } },
  };
}

export function appointmentScope(
  m: MembershipContext,
): Prisma.AppointmentWhereInput {
  if (canSeeAllClients(m)) {
    return { barbershopId: m.barbershopId };
  }
  return {
    barbershopId: m.barbershopId,
    professionalId: m.professionalId ?? "__none__",
  };
}
