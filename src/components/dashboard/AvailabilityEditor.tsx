"use client";

import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DAY_NAMES, US_TIMEZONES } from "@/lib/constants";
import type { AvailabilitySchedule, BusinessHour } from "@/types/api";
import { useUpdateAvailability } from "@/hooks/use-availability";

interface AvailabilityEditorProps {
  initialData: AvailabilitySchedule;
}

const DEFAULT_HOURS: BusinessHour[] = DAY_NAMES.map((_, i) => ({
  day_of_week: i,
  is_open: i >= 1 && i <= 5,
  start_time: "08:00",
  end_time: "17:00",
}));

export function AvailabilityEditor({ initialData }: AvailabilityEditorProps) {
  const updateAvailability = useUpdateAvailability();

  const [timezone, setTimezone] = useState(
    initialData.timezone || "America/New_York"
  );
  const [slotDuration, setSlotDuration] = useState(
    String(initialData.slot_duration_minutes || 60)
  );
  const [maxParallel, setMaxParallel] = useState(
    String(initialData.max_parallel_jobs || 1)
  );
  const [hours, setHours] = useState<BusinessHour[]>(() =>
    initialData.hours?.length === 7
      ? [...initialData.hours].sort((a, b) => a.day_of_week - b.day_of_week)
      : DEFAULT_HOURS
  );

  useEffect(() => {
    setTimezone(initialData.timezone || "America/New_York");
    setSlotDuration(String(initialData.slot_duration_minutes || 60));
    setMaxParallel(String(initialData.max_parallel_jobs || 1));
    if (initialData.hours?.length === 7) {
      setHours(
        [...initialData.hours].sort((a, b) => a.day_of_week - b.day_of_week)
      );
    }
  }, [initialData]);

  const updateDay = (dayIndex: number, patch: Partial<BusinessHour>) => {
    setHours((prev) =>
      prev.map((h) => (h.day_of_week === dayIndex ? { ...h, ...patch } : h))
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateAvailability.mutateAsync({
      timezone,
      slot_duration_minutes: Number(slotDuration),
      max_parallel_jobs: Number(maxParallel),
      hours,
    });
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="av-tz">Business Timezone</Label>
          <Select value={timezone} onValueChange={(v) => v && setTimezone(v)}>
            <SelectTrigger id="av-tz" className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {US_TIMEZONES.map((tz) => (
                <SelectItem key={tz.value} value={tz.value}>
                  {tz.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="av-slot">Slot Length</Label>
          <Select
            value={slotDuration}
            onValueChange={(v) => v && setSlotDuration(v)}
          >
            <SelectTrigger id="av-slot" className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 minutes</SelectItem>
              <SelectItem value="60">60 minutes</SelectItem>
              <SelectItem value="90">90 minutes</SelectItem>
              <SelectItem value="120">120 minutes</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="av-parallel">Max Parallel Jobs</Label>
          <Input
            id="av-parallel"
            type="number"
            min={1}
            max={20}
            value={maxParallel}
            onChange={(e) => setMaxParallel(e.target.value)}
            className="rounded-xl"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-card-foreground">
          Weekly Operating Hours
        </h3>

        <div className="divide-y divide-border rounded-2xl border border-border bg-background/50">
          {hours.map((item) => (
            <div
              key={item.day_of_week}
              className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3 min-w-[140px]">
                <Switch
                  id={`day-${item.day_of_week}`}
                  checked={item.is_open}
                  onCheckedChange={(checked) =>
                    updateDay(item.day_of_week, { is_open: checked })
                  }
                />
                <Label
                  htmlFor={`day-${item.day_of_week}`}
                  className="cursor-pointer font-medium text-card-foreground"
                >
                  {DAY_NAMES[item.day_of_week]}
                </Label>
              </div>

              {item.is_open ? (
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    value={item.start_time}
                    aria-label={`${DAY_NAMES[item.day_of_week]} start time`}
                    onChange={(e) =>
                      updateDay(item.day_of_week, {
                        start_time: e.target.value,
                      })
                    }
                    className="w-32 rounded-xl bg-card"
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input
                    type="time"
                    value={item.end_time}
                    aria-label={`${DAY_NAMES[item.day_of_week]} end time`}
                    onChange={(e) =>
                      updateDay(item.day_of_week, { end_time: e.target.value })
                    }
                    className="w-32 rounded-xl bg-card"
                  />
                </div>
              ) : (
                <span className="text-xs font-medium text-muted-foreground">
                  Closed
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={updateAvailability.isPending}
          className="gap-2 rounded-xl px-6 font-semibold"
        >
          {updateAvailability.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save Schedule
        </Button>
      </div>
    </form>
  );
}
