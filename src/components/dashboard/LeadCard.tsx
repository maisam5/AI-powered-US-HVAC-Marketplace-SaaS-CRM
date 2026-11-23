"use client";

import Link from "next/link";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Wrench } from "lucide-react";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { formatRelativeTime } from "@/lib/time";
import type { LeadSummary } from "@/types/api";
import { cn } from "cn";

interface LeadCardProps {
  lead: LeadSummary;
  isOverlay?: boolean;
}

export function LeadCard({ lead, isOverlay = false }: LeadCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: lead.id,
      data: { lead },
      disabled: isOverlay,
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-xl border border-border bg-card p-3.5 shadow-xs transition-shadow",
        isDragging && "opacity-40",
        isOverlay && "shadow-lg ring-2 ring-primary/30 rotate-1"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/dashboard/leads/${lead.id}`}
          className="text-sm font-semibold text-card-foreground hover:text-primary hover:underline line-clamp-1"
        >
          {lead.customer_name}
        </Link>

        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${lead.customer_name}`}
          className="cursor-grab rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-card-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <UrgencyBadge urgency={lead.urgency} />
        {lead.service_type && (
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            <Wrench className="size-2.5" aria-hidden="true" />
            {lead.service_type}
          </span>
        )}
      </div>

      {lead.issue_summary && (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground line-clamp-2">
          {lead.issue_summary}
        </p>
      )}

      <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{formatRelativeTime(lead.created_at)}</span>
        <Link
          href={`/dashboard/leads/${lead.id}`}
          className="font-medium text-primary hover:underline"
        >
          Details
        </Link>
      </div>
    </div>
  );
}
