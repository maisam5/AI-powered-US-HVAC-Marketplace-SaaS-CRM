import { AlertCircle, Clock, Flame } from "lucide-react";
import { URGENCY_META } from "@/lib/constants";
import type { LeadUrgency } from "@/types/api";
import { cn } from "cn";

interface UrgencyBadgeProps {
  urgency: LeadUrgency;
  className?: string;
}

export function UrgencyBadge({ urgency, className }: UrgencyBadgeProps) {
  const meta = URGENCY_META[urgency] ?? URGENCY_META.routine;
  const Icon =
    urgency === "emergency"
      ? Flame
      : urgency === "urgent"
        ? AlertCircle
        : Clock;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        meta.className,
        className
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {meta.label}
    </span>
  );
}
