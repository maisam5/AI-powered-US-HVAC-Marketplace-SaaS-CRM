"use client";

import { useState } from "react";
import { Ban, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/EmptyState";
import {
  formatBookingDate,
  formatBookingRange,
  localDateTimeToUtcIso,
} from "@/lib/time";
import type { BlockedTime } from "@/types/api";
import {
  useCreateBlockedTime,
  useDeleteBlockedTime,
} from "@/hooks/use-availability";

interface BlockedTimesListProps {
  items: BlockedTime[];
  timezone: string;
}

export function BlockedTimesList({ items, timezone }: BlockedTimesListProps) {
  const createBlock = useCreateBlockedTime();
  const deleteBlock = useDeleteBlockedTime();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [startTime, setStartTime] = useState("12:00");
  const [endTime, setEndTime] = useState("13:00");
  const [reason, setReason] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const startUtc = localDateTimeToUtcIso(date, startTime, timezone);
    const endUtc = localDateTimeToUtcIso(date, endTime, timezone);
    await createBlock.mutateAsync({
      start_at: startUtc,
      end_at: endUtc,
      reason: reason.trim() || "Blocked",
    });
    setReason("");
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-card-foreground">
          Blocked Times
        </h2>
        <p className="text-xs text-muted-foreground">
          Prevent AI bookings during holidays, team meetings, or maintenance.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-2xl border border-border bg-background/60 p-4 sm:grid-cols-5 sm:items-end"
      >
        <div className="space-y-1">
          <Label htmlFor="blk-date" className="text-xs">
            Date
          </Label>
          <Input
            id="blk-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="h-9 rounded-xl bg-card"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="blk-start" className="text-xs">
            Start
          </Label>
          <Input
            id="blk-start"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
            className="h-9 rounded-xl bg-card"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="blk-end" className="text-xs">
            End
          </Label>
          <Input
            id="blk-end"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
            className="h-9 rounded-xl bg-card"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="blk-reason" className="text-xs">
            Reason
          </Label>
          <Input
            id="blk-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Lunch / Holiday"
            className="h-9 rounded-xl bg-card"
          />
        </div>
        <Button
          type="submit"
          disabled={createBlock.isPending}
          className="h-9 gap-1.5 rounded-xl font-semibold"
        >
          {createBlock.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Plus className="size-4" />
          )}
          Block
        </Button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          icon={Ban}
          title="No blocked times"
          description="All open hours are currently available for bookings."
        />
      ) : (
        <div className="divide-y divide-border rounded-2xl border border-border">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-card-foreground">
                  {item.reason || "Blocked Time"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatBookingDate(item.start_at, timezone)} ·{" "}
                  {formatBookingRange(item.start_at, item.end_at, timezone)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Delete blocked time"
                onClick={() => deleteBlock.mutate(item.id)}
                disabled={deleteBlock.isPending}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
