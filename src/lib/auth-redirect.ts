import { LoginPermission, MemberRole } from "@prisma/client";
import { db } from "@/lib/db";

export type LoginRedirectContext = {
  path: string;
  role: MemberRole | "superadmin" | null;
  loginProfile: LoginPermission | null;
};

/**
 * Pós-login (LFBarber: coluna `role` + `roles` → membership.role + loginProfile).
 */
export async function resolvePostLoginPath(userId: string): Promise<LoginRedirectContext> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { isSuperadmin: true },
  });

  if (user?.isSuperadmin) {
    return { path: "/superadmin", role: "superadmin", loginProfile: null };
  }

  const membership = await db.membership.findFirst({
    where: { userId, isActive: true },
    orderBy: { createdAt: "asc" },
    select: {
      role: true,
      loginProfile: true,
      barbershop: { select: { slug: true } },
    },
  });

  if (!membership) {
    return { path: "/onboarding", role: null, loginProfile: null };
  }

  if (membership.role === MemberRole.client) {
    const slug = membership.barbershop.slug;
    return {
      path: `/conta?loja=${slug}`,
      role: membership.role,
      loginProfile: membership.loginProfile,
    };
  }

  if (membership.role === MemberRole.barber) {
    return {
      path: "/dashboard/agenda",
      role: membership.role,
      loginProfile: membership.loginProfile,
    };
  }

  if (membership.role === MemberRole.admin) {
    if (membership.loginProfile === LoginPermission.barbeiro) {
      return {
        path: "/dashboard/agenda",
        role: membership.role,
        loginProfile: membership.loginProfile,
      };
    }
    return {
      path: "/dashboard",
      role: membership.role,
      loginProfile: membership.loginProfile,
    };
  }

  return { path: "/dashboard", role: membership.role, loginProfile: membership.loginProfile };
}