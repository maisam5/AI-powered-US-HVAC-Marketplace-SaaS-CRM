"use client";

import { useMemo, useState } from "react";
import {
  addDays,
  format,
  startOfWeek,
  isSameDay,
} from "date-fns";
import { ChevronLeft, ChevronRight, Plus, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toBusinessDateTime, formatBookingTime } from "@/lib/time";
import type { BlockedTime, BookingDetail } from "@/types/api";
import { BookingDetailDialog, CreateSlotDialog } from "./BookingDialog";
import { cn } from "cn";

interface CalendarViewProps {
  bookings: BookingDetail[];
  blockedTimes: BlockedTime[];
  timezone: string;
  currentDate: Date;
  onDateChange: (next: Date) => void;
  view: "week" | "day";
  onViewChange: (view: "week" | "day") => void;
}

const HOURS = Array.from({ length: 13 }, (_, i) => i + 7); // 7 AM .. 7 PM

export function CalendarView({
  bookings,
  blockedTimes,
  timezone,
  currentDate,
  onDateChange,
  view,
  onViewChange,
}: CalendarViewProps) {
  const [selectedBooking, setSelectedBooking] = useState<BookingDetail | null>(
    null
  );
  const [createModal, setCreateModal] = useState<{
    open: boolean;
    date: string;
    time: string;
  }>({
    open: false,
    date: format(currentDate, "yyyy-MM-dd"),
    time: "09:00",
  });

  const days = useMemo(() => {
    if (view === "day") return [currentDate];
    const start = startOfWeek(currentDate, { weekStartsOn: 0 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [currentDate, view]);

  const handleNavigate = (dir: -1 | 1) => {
    const step = view === "week" ? 7 : 1;
    onDateChange(addDays(currentDate, dir * step));
  };

  const openSlotCreate = (day: Date, hour: number) => {
    setCreateModal({
      open: true,
      date: format(day, "yyyy-MM-dd"),
      time: `${String(hour).padStart(2, "0")}:00`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-xs">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => handleNavigate(-1)}
            aria-label="Previous"
            className="rounded-lg"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onDateChange(new Date())}
            className="rounded-lg text-xs"
          >
            Today
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => handleNavigate(1)}
            aria-label="Next"
            className="rounded-lg"
          >
            <ChevronRight className="size-4" />
          </Button>
          <h2 className="ml-2 text-sm font-semibold text-card-foreground sm:text-base">
            {view === "day"
              ? format(currentDate, "EEEE, MMM d, yyyy")
              : `${format(days[0], "MMM d")} – ${format(
                  days[days.length - 1],
                  "MMM d, yyyy"
                )}`}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-background p-0.5">
            <Button
              type="button"
              size="xs"
              variant={view === "week" ? "default" : "ghost"}
              onClick={() => onViewChange("week")}
              className="rounded-lg"
            >
              Week
            </Button>
            <Button
              type="button"
              size="xs"
              variant={view === "day" ? "default" : "ghost"}
              onClick={() => onViewChange("day")}
              className="rounded-lg"
            >
              Day
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => openSlotCreate(currentDate, 9)}
            className="gap-1.5 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          >
            <Plus className="size-4" />
            Add
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
        <div className={cn("min-w-[680px]", view === "day" && "min-w-0")}>
          {/* Day Headers */}
          <div
            className={cn(
              "grid border-b border-border bg-background/60",
              view === "week"
                ? "grid-cols-[72px_repeat(7,minmax(0,1fr))]"
                : "grid-cols-[72px_minmax(0,1fr)]"
            )}
          >
            <div className="p-3 text-[11px] font-medium text-muted-foreground">
              {timezone.split("/")[1]?.replace("_", " ") ?? "Local"}
            </div>
            {days.map((day) => {
              const isToday = isSameDay(day, new Date());
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "border-l border-border px-2 py-2.5 text-center",
                    isToday && "bg-secondary/40"
                  )}
                >
                  <p className="text-[11px] font-medium uppercase text-muted-foreground">
                    {format(day, "EEE")}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 inline-flex size-7 items-center justify-center rounded-full text-sm font-bold",
                      isToday
                        ? "bg-primary text-primary-foreground"
                        : "text-card-foreground"
                    )}
                  >
                    {format(day, "d")}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Hour Rows */}
          <div className="divide-y divide-border/70">
            {HOURS.map((hour) => {
              const label =
                hour === 12
                  ? "12 PM"
                  : hour > 12
                    ? `${hour - 12} PM`
                    : `${hour} AM`;

              return (
                <div
                  key={hour}
                  className={cn(
                    "grid min-h-[64px]",
                    view === "week"
                      ? "grid-cols-[72px_repeat(7,minmax(0,1fr))]"
                      : "grid-cols-[72px_minmax(0,1fr)]"
                  )}
                >
                  <div className="px-2 py-2 text-right text-[11px] font-medium text-muted-foreground">
                    {label}
                  </div>

                  {days.map((day) => {
                    const dayStr = format(day, "yyyy-MM-dd");

                    const slotBookings = bookings.filter((b) => {
                      const dt = toBusinessDateTime(b.start_at, timezone);
                      return dt.toFormat("yyyy-MM-dd") === dayStr && dt.hour === hour;
                    });

                    const slotBlocks = blockedTimes.filter((bt) => {
                      const dt = toBusinessDateTime(bt.start_at, timezone);
                      return dt.toFormat("yyyy-MM-dd") === dayStr && dt.hour === hour;
                    });

                    return (
                      <div
                        key={`${dayStr}-${hour}`}
                        onClick={() => openSlotCreate(day, hour)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openSlotCreate(day, hour);
                          }
                        }}
                        aria-label={`Schedule on ${format(day, "MMM d")} at ${label}`}
                        className="group relative border-l border-border p-1 transition-colors hover:bg-secondary/20 cursor-pointer space-y-1"
                      >
                        {slotBookings.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBooking(b);
                            }}
                            className={cn(
                              "w-full rounded-lg border px-2 py-1 text-left text-[11px] transition-shadow hover:shadow-xs",
                              b.status === "cancelled"
                                ? "border-slate-200 bg-slate-100 text-slate-500 line-through"
                                : b.urgency === "emergency"
                                  ? "border-red-200 bg-red-50 text-red-900"
                                  : "border-primary/30 bg-secondary/70 text-card-foreground"
                            )}
                          >
                            <p className="truncate font-semibold">
                              {b.customer_name}
                            </p>
                            <p className="truncate text-[10px] opacity-80">
                              {formatBookingTime(b.start_at, timezone)} ·{" "}
                              {b.service_type}
                            </p>
                          </button>
                        ))}

                        {slotBlocks.map((bt) => (
                          <div
                            key={bt.id}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-900"
                          >
                            <Ban className="size-3 shrink-0" />
                            <span className="truncate">
                              {bt.reason || "Blocked"}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <CreateSlotDialog
        open={createModal.open}
        onOpenChange={(open) => setCreateModal((prev) => ({ ...prev, open }))}
        defaultDate={createModal.date}
        defaultTime={createModal.time}
        timezone={timezone}
      />

      <BookingDetailDialog
        booking={selectedBooking}
        onOpenChange={(open) => {
          if (!open) setSelectedBooking(null);
        }}
        timezone={timezone}
      />
    </div>
  );
}
