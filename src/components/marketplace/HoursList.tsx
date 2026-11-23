import { Clock } from "lucide-react";
import { DAY_NAMES } from "@/lib/constants";
import { formatTime24to12 } from "@/lib/time";
import type { BusinessHour } from "@/types/api";

interface HoursListProps {
  hours: BusinessHour[];
  timezone?: string;
  is24x7?: boolean;
}

export function HoursList({ hours, timezone, is24x7 }: HoursListProps) {
  const sorted = [...hours].sort((a, b) => a.day_of_week - b.day_of_week);

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-card-foreground">
          <Clock className="size-5 text-primary" aria-hidden="true" />
          Working Hours
        </h2>
        {timezone && (
          <span className="text-xs text-muted-foreground">
            Timezone: {timezone.replace("_", " ")}
          </span>
        )}
      </div>

      {is24x7 && (
        <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-900">
          24/7 emergency dispatch available outside standard hours.
        </p>
      )}

      {sorted.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Contact business for current hours.
        </p>
      ) : (
        <dl className="mt-4 divide-y divide-border/60 text-sm">
          {sorted.map((item) => (
            <div
              key={item.day_of_week}
              className="flex items-center justify-between py-2.5"
            >
              <dt className="font-medium text-card-foreground">
                {DAY_NAMES[item.day_of_week] ?? `Day ${item.day_of_week}`}
              </dt>
              <dd className="text-muted-foreground">
                {item.is_open
                  ? `${formatTime24to12(item.start_time)} – ${formatTime24to12(
                      item.end_time
                    )}`
                  : "Closed"}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
