import { Plan, PlanStatus } from "@prisma/client";

export const PLAN_FIXTURES = {
  trial: {
    plan: Plan.start,
    planStatus: PlanStatus.trial,
    trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    platformBillingCustomerId: null,
    platformBillingSubscriptionId: null,
  },
  trialExpired: {
    plan: Plan.start,
    planStatus: PlanStatus.trial,
    trialEndsAt: new Date("2023-01-01T00:00:00.000Z"),
    platformBillingCustomerId: null,
    platformBillingSubscriptionId: null,
  },
  active: {
    plan: Plan.start,
    planStatus: PlanStatus.active,
    trialEndsAt: null,
    platformBillingCustomerId: "cus_000001",
    platformBillingSubscriptionId: "sub_000001",
  },
  suspended: {
    plan: Plan.start,
    planStatus: PlanStatus.suspended,
    trialEndsAt: null,
    platformBillingCustomerId: "cus_000002",
    platformBillingSubscriptionId: "sub_000002",
  },
  cancelled: {
    plan: Plan.start,
    planStatus: PlanStatus.cancelled,
    trialEndsAt: null,
    platformBillingCustomerId: "cus_000003",
    platformBillingSubscriptionId: null,
  },
  lifetime: {
    plan: Plan.pro,
    planStatus: PlanStatus.lifetime,
    trialEndsAt: null,
    platformBillingCustomerId: null,
    platformBillingSubscriptionId: null,
  },
} as const;
