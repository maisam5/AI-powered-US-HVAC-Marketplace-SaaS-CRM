import type { schema } from "@/db";

export const ANNUAL_PRICE_USD = 50;
export const TRIAL_DAYS = 14;

export interface SubscriptionState {
  status: "trial" | "active" | "expired";
  trialEndsAt: string;
  subscriptionEndsAt: string | null;
  daysLeft: number;
  isBlocked: boolean;
  annualPriceUsd: number;
}

export function getTrialEndDate(createdAt: Date, trialEndsAt?: Date | null): Date {
  if (trialEndsAt) return trialEndsAt;
  return new Date(createdAt.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
}

export function getSubscriptionState(
  biz: Pick<
    typeof schema.businesses.$inferSelect,
    "createdAt" | "subscriptionStatus" | "trialEndsAt" | "subscriptionEndsAt"
  >
): SubscriptionState {
  const now = new Date();
  const trialEnd = getTrialEndDate(biz.createdAt, biz.trialEndsAt);

  if (
    biz.subscriptionStatus === "active" &&
    (!biz.subscriptionEndsAt || biz.subscriptionEndsAt > now)
  ) {
    const msLeft = biz.subscriptionEndsAt
      ? biz.subscriptionEndsAt.getTime() - now.getTime()
      : 365 * 24 * 60 * 60 * 1000;
    return {
      status: "active",
      trialEndsAt: trialEnd.toISOString(),
      subscriptionEndsAt: biz.subscriptionEndsAt?.toISOString() ?? null,
      daysLeft: Math.max(0, Math.ceil(msLeft / (24 * 60 * 60 * 1000))),
      isBlocked: false,
      annualPriceUsd: ANNUAL_PRICE_USD,
    };
  }

  if (trialEnd > now && biz.subscriptionStatus !== "expired") {
    const msLeft = trialEnd.getTime() - now.getTime();
    return {
      status: "trial",
      trialEndsAt: trialEnd.toISOString(),
      subscriptionEndsAt: null,
      daysLeft: Math.max(1, Math.ceil(msLeft / (24 * 60 * 60 * 1000))),
      isBlocked: false,
      annualPriceUsd: ANNUAL_PRICE_USD,
    };
  }

  return {
    status: "expired",
    trialEndsAt: trialEnd.toISOString(),
    subscriptionEndsAt: biz.subscriptionEndsAt?.toISOString() ?? null,
    daysLeft: 0,
    isBlocked: true,
    annualPriceUsd: ANNUAL_PRICE_USD,
  };
}
