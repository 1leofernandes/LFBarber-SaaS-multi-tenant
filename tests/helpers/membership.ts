import { vi } from "vitest";
import { LoginPermission, MemberRole } from "@prisma/client";
import type { MembershipContext } from "@/lib/permissions";

export function makeMembershipContext(
  overrides: Partial<MembershipContext> = {},
): MembershipContext {
  return {
    membershipId: "mem-test-id-001",
    userId: "user-test-id-001",
    role: MemberRole.admin,
    loginProfile: LoginPermission.barbeiro,
    barbershopId: "shop-test-id-001",
    professionalId: "prof-test-id-001",
    ...overrides,
  };
}

/**
 * Returns a module-level mock factory for `@/lib/permissions`.
 * Use at the top level of your test file with `vi.mock`:
 *
 *   vi.mock("@/lib/permissions", () => createPermissionsMock());
 *   // or with a custom context:
 *   const ctx = makeMembershipContext({ role: MemberRole.barber });
 *   vi.mock("@/lib/permissions", () => createPermissionsMock(ctx));
 *
 * Never call vi.mock() inside a function — Vitest hoists all vi.mock() calls
 * to before any imports, so wrapping them in a function causes unexpected behavior.
 */
export function createPermissionsMock(ctx: MembershipContext = makeMembershipContext()) {
  return {
    requireMembership: vi.fn().mockResolvedValue(ctx),
    getCurrentMembership: vi.fn().mockResolvedValue(ctx),
    requireRole: vi.fn().mockResolvedValue(ctx),
    requireMembershipWithBilling: vi.fn().mockResolvedValue(ctx),
    checkBillingAccess: vi.fn().mockResolvedValue(undefined),
    isAdmin: (m: MembershipContext) => m.role === "admin",
    isOwner: (m: MembershipContext) => m.role === "admin",
    canSeeAllClients: (m: MembershipContext) => m.role === "admin",
    clientScope: vi.fn().mockReturnValue({ barbershopId: ctx.barbershopId }),
    appointmentScope: vi.fn().mockReturnValue({ barbershopId: ctx.barbershopId }),
  };
}
