"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useActivateSubscription,
  useOwnerSubscription,
  useVerifyStripeCheckout,
} from "@/hooks/use-dashboard";

function SubscriptionGateInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data } = useOwnerSubscription();
  const startCheckout = useActivateSubscription();
  const verifyCheckout = useVerifyStripeCheckout();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const verifiedRef = useRef(false);

  useEffect(() => {
    const checkoutState = searchParams.get("checkout");
    const sessionId = searchParams.get("session_id");

    if (checkoutState === "success" && sessionId && !verifiedRef.current) {
      verifiedRef.current = true;
      verifyCheckout.mutate(sessionId, {
        onSettled: () => {
          router.replace("/dashboard", { scroll: false });
        },
      });
    } else if (checkoutState === "cancelled" && !verifiedRef.current) {
      verifiedRef.current = true;
      toast.info("Stripe checkout was cancelled.");
      router.replace("/dashboard", { scroll: false });
    }
  }, [router, searchParams, verifyCheckout]);

  if (!data) return null;

  const isBlocked = data.isBlocked;

  return (
    <>
      {/* Trial Banner (when still in 14-day trial) */}
      {data.status === "trial" && !isBlocked && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/50 px-4 py-2 text-xs text-card-foreground sm:px-6">
          <div className="flex items-center gap-2">
            <Clock className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <strong>14-day Free Trial:</strong> {data.daysLeft}{" "}
              {data.daysLeft === 1 ? "day" : "days"} remaining.
            </span>
          </div>
          <Button
            type="button"
            size="xs"
            onClick={() => setUpgradeOpen(true)}
            className="gap-1.5 rounded-lg bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          >
            <Sparkles className="size-3" aria-hidden="true" />
            Upgrade (${data.annualPriceUsd}/yr)
          </Button>
        </div>
      )}

      {/* Blocking Paywall Overlay when 14-day trial has expired */}
      {isBlocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sub-paywall-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <Lock className="size-7" aria-hidden="true" />
              </div>
              <h2
                id="sub-paywall-title"
                className="text-2xl font-bold tracking-tight text-card-foreground"
              >
                Pay to access your dashboard
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Your 14-day free trial has ended. Complete payment with Stripe
                to unlock your CRM and bookings.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-primary/25 bg-background/70 p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-card-foreground">
                  Annual Owner Plan
                </span>
                <div>
                  <span className="text-3xl font-extrabold text-primary">
                    ${data.annualPriceUsd}
                  </span>
                  <span className="text-xs text-muted-foreground"> / year</span>
                </div>
              </div>

              <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  Unlimited AI booking assistant &amp; lead capture
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  Kanban CRM pipeline &amp; customer transcripts
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                  Dispatch calendar &amp; availability scheduling
                </li>
              </ul>
            </div>

            <Button
              type="button"
              size="lg"
              disabled={startCheckout.isPending || verifyCheckout.isPending}
              onClick={() => startCheckout.mutate()}
              className="mt-6 h-11 w-full gap-2 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
            >
              {startCheckout.isPending || verifyCheckout.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Redirecting to Stripe...
                </>
              ) : (
                <>
                  <CreditCard className="size-4" aria-hidden="true" />
                  Pay ${data.annualPriceUsd}/year with Stripe
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Optional Early Upgrade Dialog */}
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upgrade to Annual Plan</DialogTitle>
            <DialogDescription>
              Subscribe via Stripe for{" "}
              <strong>${data.annualPriceUsd}/year</strong> to keep full access
              after your trial.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-2xl border border-border bg-background/60 p-4 space-y-2 text-xs text-muted-foreground">
            <p className="text-sm font-bold text-card-foreground">
              ${data.annualPriceUsd} / year
            </p>
            <p>
              Includes unlimited leads, AI bookings, dispatch calendar, and
              profile management.
            </p>
          </div>

          <Button
            type="button"
            disabled={startCheckout.isPending}
            onClick={() => startCheckout.mutate()}
            className="h-11 w-full gap-2 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          >
            {startCheckout.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Redirecting to Stripe...
              </>
            ) : (
              <>
                <CreditCard className="size-4" />
                Pay ${data.annualPriceUsd}/year with Stripe
              </>
            )}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SubscriptionGate() {
  return (
    <Suspense fallback={null}>
      <SubscriptionGateInner />
    </Suspense>
  );
}
