"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bot,
  CalendarCheck2,
  CheckCircle2,
  Search,
  ShieldCheck,
  Sparkles,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { RegisterBusinessDialog } from "@/components/auth/RegisterBusinessDialog";
import { SearchBar } from "@/components/marketplace/SearchBar";
import { ServiceChips } from "@/components/marketplace/ServiceChips";
import { BusinessCard } from "@/components/marketplace/BusinessCard";
import { BusinessCardSkeleton } from "@/components/shared/Skeletons";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { useBusinesses } from "@/hooks/use-businesses";
import { api, getErrorMessage } from "@/lib/api";
import { cn } from "cn";

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Search local pros",
    description:
      "Enter your ZIP code, city, or share your location to see vetted HVAC technicians near you with real ratings.",
    icon: Search,
  },
  {
    step: "02",
    title: "Chat with AI to diagnose",
    description:
      "Describe your AC, furnace, or thermostat issue. Our AI assistant checks live availability and urgency.",
    icon: Bot,
  },
  {
    step: "03",
    title: "Confirm & add to calendar",
    description:
      "Lock in your time slot in seconds, receive an instant confirmation link, and download a calendar invite.",
    icon: CalendarCheck2,
  },
];

export default function HomePage() {
  const router = useRouter();
  const [demoLoading, setDemoLoading] = useState(false);
  const { data, isLoading, isError, refetch } = useBusinesses({ page: 1 });

  const featured = data?.items?.slice(0, 6) ?? [];

  const handleTryDemo = async () => {
    setDemoLoading(true);
    try {
      const res = await api.demoLogin();
      toast.success("Signed into demo owner account");
      router.push(res.redirectTo || "/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-secondary/50 via-background to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-primary shadow-xs">
              <ShieldCheck className="size-4 text-accent" aria-hidden="true" />
              Trusted HVAC Marketplace &amp; Instant AI Scheduling
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-card-foreground sm:text-5xl lg:text-6xl">
              Fast, reliable{" "}
              <span className="text-primary">heating &amp; cooling</span> pros
              near you
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Compare local licensed HVAC contractors across the USA, check
              24/7 emergency availability, and book your service appointment in
              seconds with AI.
            </p>

            <div className="mt-8">
              <SearchBar size="hero" />
            </div>

            <div className="mt-6 flex justify-center">
              <ServiceChips asLinks />
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <RegisterBusinessDialog
                trigger={
                  <Button
                    type="button"
                    size="lg"
                    className="h-11 gap-2 rounded-xl bg-primary px-6 font-semibold shadow-xs"
                  >
                    List your business
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                }
              />

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleTryDemo}
                disabled={demoLoading}
                className="h-11 gap-2 rounded-xl border-amber-300 bg-amber-50/70 px-5 font-semibold text-amber-900 hover:bg-amber-100"
              >
                {demoLoading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-4 text-amber-600" aria-hidden="true" />
                )}
                Try owner demo
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Simple &amp; Transparent
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl">
            How HVACConnect works
          </h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            From urgent AC breakdown to seasonal tune-up, book a local pro in
            three quick steps.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-border bg-card p-6 shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-bold tracking-widest text-primary/60">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-card-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Businesses */}
      <section className="border-t border-border bg-card/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                Top Rated Contractors
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl">
                Featured HVAC businesses
              </h2>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Browse all contractors
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8">
            {isLoading ? (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <BusinessCardSkeleton key={idx} />
                ))}
              </div>
            ) : isError ? (
              <ErrorState
                title="Couldn't load featured businesses"
                onRetry={() => refetch()}
              />
            ) : featured.length === 0 ? (
              <EmptyState
                title="No businesses available yet"
                description="Be the first HVAC business to list on HVACConnect."
                action={
                  <Link
                    href="/register"
                    className={cn(
                      buttonVariants({ variant: "default" }),
                      "rounded-xl"
                    )}
                  >
                    List your business
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {featured.map((biz) => (
                  <BusinessCard key={biz.id} business={biz} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Owner CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-primary px-6 py-10 text-primary-foreground shadow-lg sm:px-12 sm:py-14">
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Run an HVAC company? Turn visitors into booked jobs 24/7.
              </h2>
              <p className="text-sm leading-relaxed text-teal-100 sm:text-base">
                Get your own marketplace profile, an AI booking assistant that
                qualifies leads while you&apos;re in the field, a Kanban CRM
                pipeline, and a live availability calendar.
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-teal-100 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-accent" />
                  AI lead intake &amp; urgency triage
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-accent" />
                  Double-booking protection
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-accent" />
                  Timezone-aware calendar
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <RegisterBusinessDialog
                trigger={
                  <Button
                    type="button"
                    size="lg"
                    className="h-11 rounded-xl bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent/90"
                  >
                    Get started free
                  </Button>
                }
              />
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={handleTryDemo}
                disabled={demoLoading}
                className="h-11 rounded-xl px-5 font-semibold"
              >
                {demoLoading ? "Opening demo..." : "Explore Owner Demo"}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
