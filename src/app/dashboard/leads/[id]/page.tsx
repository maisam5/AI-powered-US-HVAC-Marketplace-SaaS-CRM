"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Bot,
  CalendarClock,
  Loader2,
  Mail,
  Phone,
  Save,
  User,
  Wrench,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { ErrorState } from "@/components/shared/ErrorState";
import { useOwnerLead, useUpdateLead } from "@/hooks/use-owner-leads";
import { LEAD_STAGES } from "@/lib/constants";
import {
  formatBookingDate,
  formatBookingRange,
  formatRelativeTime,
} from "@/lib/time";
import type { LeadStage } from "@/types/api";
import { cn } from "cn";

function LeadDetailContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data: lead, isLoading, isError, refetch } = useOwnerLead(id);
  const updateLead = useUpdateLead(id);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (lead) {
      setNotes(lead.notes ?? "");
    }
  }, [lead]);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !lead) {
    return (
      <ErrorState
        title="Lead not found"
        message="Unable to load this lead's details."
        onRetry={() => refetch()}
      />
    );
  }

  const handleStageChange = (stage: LeadStage) => {
    updateLead.mutate({ stage });
  };

  const handleSaveNotes = () => {
    updateLead.mutate({ notes });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/leads"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Leads Pipeline
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {lead.customer_phone && (
            <a
              href={`tel:${lead.customer_phone}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-1.5 rounded-xl"
              )}
            >
              <Phone className="size-4 text-primary" aria-hidden="true" />
              Call
            </a>
          )}
          {lead.customer_email && (
            <a
              href={`mailto:${lead.customer_email}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-1.5 rounded-xl"
              )}
            >
              <Mail className="size-4 text-primary" aria-hidden="true" />
              Email
            </a>
          )}

          <Select
            value={lead.stage}
            onValueChange={(val) => {
              if (val) handleStageChange(val as LeadStage);
            }}
          >
            <SelectTrigger
              aria-label="Lead stage"
              className="h-8 w-36 rounded-xl bg-card font-medium"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LEAD_STAGES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Customer + Issue + Notes */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <User className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-card-foreground">
                    {lead.customer_name}
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    Created {formatRelativeTime(lead.created_at)}
                  </p>
                </div>
              </div>
              <UrgencyBadge urgency={lead.urgency} />
            </div>

            <div className="space-y-2 border-t border-border pt-4 text-sm">
              <p>
                <span className="font-medium text-muted-foreground">
                  Phone:{" "}
                </span>
                {lead.customer_phone ? (
                  <a
                    href={`tel:${lead.customer_phone}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {lead.customer_phone}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not provided</span>
                )}
              </p>
              <p>
                <span className="font-medium text-muted-foreground">
                  Email:{" "}
                </span>
                {lead.customer_email ? (
                  <a
                    href={`mailto:${lead.customer_email}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {lead.customer_email}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not provided</span>
                )}
              </p>
              <p>
                <span className="font-medium text-muted-foreground">
                  Address:{" "}
                </span>
                <span className="text-card-foreground">
                  {lead.customer_address || "Not provided"}
                </span>
              </p>
              <p>
                <span className="font-medium text-muted-foreground">
                  ZIP Code:{" "}
                </span>
                <span className="font-mono text-card-foreground">
                  {lead.customer_zip || "Not provided"}
                </span>
              </p>
            </div>
          </div>

          {/* Issue & System Info */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-card-foreground">
              <Wrench className="size-4 text-primary" aria-hidden="true" />
              Issue &amp; System Details
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {lead.issue_summary || "No issue summary recorded."}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="text-muted-foreground">Service Type</p>
                <p className="mt-0.5 font-semibold text-card-foreground">
                  {lead.service_type || "General"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="text-muted-foreground">System Type / Age</p>
                <p className="mt-0.5 font-semibold text-card-foreground">
                  {[lead.system_type, lead.system_age]
                    .filter(Boolean)
                    .join(" · ") || "Unknown"}
                </p>
              </div>
            </div>
          </div>

          {/* Booking Info if linked */}
          {lead.booking && (
            <div className="rounded-2xl border border-primary/30 bg-card p-6 shadow-xs space-y-2">
              <h2 className="flex items-center gap-2 text-base font-semibold text-card-foreground">
                <CalendarClock
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                Linked Appointment
              </h2>
              <p className="text-sm font-semibold text-card-foreground">
                {formatBookingDate(
                  lead.booking.start_at,
                  lead.booking.business_timezone
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatBookingRange(
                  lead.booking.start_at,
                  lead.booking.end_at,
                  lead.booking.business_timezone
                )}
              </p>
              <p className="text-xs capitalize text-primary font-medium">
                Status: {lead.booking.status}
              </p>
            </div>
          )}

          {/* Notes */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-3">
            <h2 className="text-base font-semibold text-card-foreground">
              Internal Notes
            </h2>
            <Textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add dispatch notes, parts needed, or follow-up details..."
              className="rounded-xl"
            />
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={handleSaveNotes}
                disabled={updateLead.isPending}
                className="gap-1.5 rounded-xl font-semibold"
              >
                {updateLead.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5" />
                )}
                Save Notes
              </Button>
            </div>
          </div>
        </div>

        {/* Right: Read-only AI Chat Transcript */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <h2 className="flex items-center gap-2 text-base font-semibold text-card-foreground">
              <Bot className="size-5 text-primary" aria-hidden="true" />
              AI Chat Transcript
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Read-only conversation between the homeowner and your AI booking
              assistant.
            </p>

            <div className="mt-4 max-h-[600px] space-y-3 overflow-y-auto rounded-2xl border border-border bg-background/50 p-4">
              {lead.transcript.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No chat transcript available for this lead.
                </p>
              ) : (
                lead.transcript.map((msg, idx) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id ?? idx}
                      className={cn(
                        "flex flex-col",
                        isUser ? "items-end" : "items-start"
                      )}
                    >
                      <span className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {isUser ? lead.customer_name : "AI Assistant"}
                      </span>
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
                          isUser
                            ? "rounded-br-sm bg-primary text-primary-foreground"
                            : "rounded-bl-sm border border-border bg-card text-card-foreground"
                        )}
                      >
                        {msg.content}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LeadDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <LeadDetailContent />
    </Suspense>
  );
}
