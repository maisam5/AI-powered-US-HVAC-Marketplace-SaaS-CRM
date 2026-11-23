"use client";

import Link from "next/link";
import {
  CalendarCheck,
  CalendarClock,
  Flame,
  Users,
  ArrowRight,
  Clock,
} from "lucide-react";
import { useDashboard } from "@/hooks/use-dashboard";
import { StatCard } from "@/components/dashboard/StatCard";
import { LeadsByStageChart } from "@/components/dashboard/LeadsByStageChart";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { DashboardSkeleton } from "@/components/shared/Skeletons";
import { ErrorState } from "@/components/shared/ErrorState";
import { EmptyState } from "@/components/shared/EmptyState";
import { formatDateTimeShort, formatRelativeTime } from "@/lib/time";

export default function DashboardOverviewPage() {
  const { data, isLoading, isError, refetch } = useDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
          Dashboard Overview
        </h1>
        <DashboardSkeleton />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Couldn't load dashboard"
        message="Unable to fetch your business metrics right now."
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
            Dashboard Overview
          </h1>
          <p className="text-sm text-muted-foreground">
            Track new AI leads, today&apos;s jobs, and emergency requests.
          </p>
        </div>
        <Link
          href="/dashboard/leads"
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-xs hover:bg-primary/90"
        >
          Open Leads Pipeline
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="New Leads"
          value={data.new_leads}
          subtitle="Awaiting first contact"
          icon={Users}
        />
        <StatCard
          title="Bookings Today"
          value={data.bookings_today}
          subtitle="Scheduled for today"
          icon={CalendarCheck}
        />
        <StatCard
          title="Upcoming Bookings"
          value={data.upcoming_bookings_count}
          subtitle="Next 7 days"
          icon={CalendarClock}
          tone="accent"
        />
        <StatCard
          title="Emergencies"
          value={data.emergencies_count}
          subtitle="High-priority leads"
          icon={Flame}
          tone="danger"
        />
      </div>

      {/* Chart + Upcoming Bookings */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LeadsByStageChart data={data.leads_by_stage} />
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-card-foreground">
              Upcoming Bookings
            </h2>
            <Link
              href="/dashboard/calendar"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Calendar
            </Link>
          </div>

          {data.upcoming_bookings.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No upcoming bookings"
              description="New bookings from your AI chat or calendar will appear here."
              className="flex-1 py-8"
            />
          ) : (
            <div className="space-y-3">
              {data.upcoming_bookings.slice(0, 5).map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-border bg-background/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-card-foreground">
                      {b.customer_name}
                    </p>
                    <span className="shrink-0 text-xs font-medium text-primary">
                      {formatDateTimeShort(b.start_at, data.timezone)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {b.service_type}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Leads */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-card-foreground">
            Recent Leads
          </h2>
          <Link
            href="/dashboard/leads"
            className="text-xs font-semibold text-primary hover:underline"
          >
            View all
          </Link>
        </div>

        {data.recent_leads.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No leads yet"
            description="When customers chat with your AI assistant, leads appear here."
            className="py-8"
          />
        ) : (
          <div className="divide-y divide-border">
            {data.recent_leads.slice(0, 6).map((lead) => (
              <Link
                key={lead.id}
                href={`/dashboard/leads/${lead.id}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3 transition-colors hover:bg-muted/40 px-2 rounded-xl"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-card-foreground">
                    {lead.customer_name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground max-w-md">
                    {lead.issue_summary || lead.service_type || "HVAC inquiry"}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <UrgencyBadge urgency={lead.urgency} />
                  <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium capitalize text-muted-foreground">
                    {lead.stage}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatRelativeTime(lead.created_at)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
