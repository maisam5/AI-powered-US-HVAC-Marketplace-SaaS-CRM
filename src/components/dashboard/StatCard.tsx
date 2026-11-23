import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  tone?: "default" | "accent" | "danger";
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "default",
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <div
          className={cn(
            "flex size-9 items-center justify-center rounded-xl",
            tone === "danger"
              ? "bg-red-50 text-red-600"
              : tone === "accent"
                ? "bg-amber-50 text-amber-600"
                : "bg-secondary text-primary"
          )}
        >
          <Icon className="size-4.5" aria-hidden="true" />
        </div>
      </div>

      <p className="mt-3 text-3xl font-bold tracking-tight text-card-foreground">
        {value}
      </p>

      {subtitle && (
        <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
      )}
    </div>
  );
}
