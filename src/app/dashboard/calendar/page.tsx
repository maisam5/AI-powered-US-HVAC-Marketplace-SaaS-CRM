"use client";

import { useEffect, useMemo, useState } from "react";
import { endOfWeek, startOfWeek, startOfDay, endOfDay } from "date-fns";
import { CalendarView } from "@/components/dashboard/CalendarView";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { useOwnerBookings } from "@/hooks/use-owner-bookings";

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [view, setView] = useState<"week" | "day">("week");

  useEffect(() => {
    setCurrentDate(new Date());
  }, []);

  const { fromIso, toIso } = useMemo(() => {
    if (!currentDate) return { fromIso: "", toIso: "" };
    const start =
      view === "week"
        ? startOfWeek(currentDate, { weekStartsOn: 0 })
        : startOfDay(currentDate);
    const end =
      view === "week"
        ? endOfWeek(currentDate, { weekStartsOn: 0 })
        : endOfDay(currentDate);
    return {
      fromIso: start.toISOString(),
      toIso: end.toISOString(),
    };
  }, [currentDate, view]);

  const { data, isLoading, isError, refetch } = useOwnerBookings(fromIso, toIso);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
          Dispatch Calendar
        </h1>
        <p className="text-sm text-muted-foreground">
          Click any empty slot to add a manual booking or block time. Click a
          booking to reschedule or cancel.
        </p>
      </div>

      {!currentDate || isLoading ? (
        <Skeleton className="h-[580px] w-full rounded-2xl" />
      ) : isError || !data ? (
        <ErrorState
          title="Couldn't load calendar"
          onRetry={() => refetch()}
        />
      ) : (
        <CalendarView
          bookings={data.bookings}
          blockedTimes={data.blocked_times}
          timezone={data.timezone || "America/New_York"}
          currentDate={currentDate}
          onDateChange={setCurrentDate}
          view={view}
          onViewChange={setView}
        />
      )}
    </div>
  );
}
