import Link from "next/link";
import { Flame, Snowflake, Thermometer, Wrench, ShieldCheck } from "lucide-react";
import { PRIMARY_SERVICE_CHIPS } from "@/lib/constants";
import { cn } from "cn";

const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "AC Repair": Snowflake,
  Heating: Flame,
  Installation: Wrench,
  Maintenance: ShieldCheck,
  "24/7 Emergency": Thermometer,
};

interface ServiceChipsProps {
  selected?: string;
  onSelect?: (service: string) => void;
  asLinks?: boolean;
  className?: string;
}

export function ServiceChips({
  selected,
  onSelect,
  asLinks = false,
  className,
}: ServiceChipsProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      {PRIMARY_SERVICE_CHIPS.map((service) => {
        const Icon = SERVICE_ICONS[service] ?? Wrench;
        const isEmergency = service === "24/7 Emergency";
        const isActive = selected === service;

        const chipClasses = cn(
          "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-all",
          isActive
            ? "border-primary bg-primary text-primary-foreground shadow-xs"
            : isEmergency
              ? "border-amber-200 bg-amber-50 text-amber-900 hover:border-amber-300 hover:bg-amber-100"
              : "border-border bg-card text-card-foreground hover:border-primary/40 hover:bg-secondary/60"
        );

        if (asLinks) {
          const href = isEmergency
            ? "/search?emergency=true"
            : `/search?service=${encodeURIComponent(service)}`;
          return (
            <Link key={service} href={href} className={chipClasses}>
              <Icon className="size-4" aria-hidden="true" />
              {service}
            </Link>
          );
        }

        return (
          <button
            key={service}
            type="button"
            onClick={() => onSelect?.(isActive ? "" : service)}
            className={chipClasses}
          >
            <Icon className="size-4" aria-hidden="true" />
            {service}
          </button>
        );
      })}
    </div>
  );
}
