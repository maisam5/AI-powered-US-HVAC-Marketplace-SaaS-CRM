"use client";

import { useEffect, useState } from "react";
import { Loader2, CalendarX2, Clock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HVAC_SERVICES } from "@/lib/constants";
import {
  formatBookingDate,
  formatBookingRange,
  localDateTimeToUtcIso,
  toBusinessDateTime,
} from "@/lib/time";
import type { BookingDetail, LeadUrgency } from "@/types/api";
import {
  useCreateOwnerBooking,
  useUpdateOwnerBooking,
} from "@/hooks/use-owner-bookings";
import { useCreateBlockedTime } from "@/hooks/use-availability";

interface CreateSlotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string; // yyyy-MM-dd
  defaultTime: string; // HH:mm
  timezone: string;
}

export function CreateSlotDialog({
  open,
  onOpenChange,
  defaultDate,
  defaultTime,
  timezone,
}: CreateSlotDialogProps) {
  const createBooking = useCreateOwnerBooking();
  const createBlocked = useCreateBlockedTime();

  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState(defaultTime);
  const [durationMins, setDurationMins] = useState("60");

  // Booking fields
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [serviceType, setServiceType] = useState<string>(HVAC_SERVICES[0]);
  const [urgency, setUrgency] = useState<LeadUrgency>("routine");
  const [issueSummary, setIssueSummary] = useState("");

  // Block fields
  const [blockReason, setBlockReason] = useState("");

  useEffect(() => {
    setDate(defaultDate);
    setStartTime(defaultTime);
  }, [defaultDate, defaultTime, open]);

  const computeRange = () => {
    const startUtc = localDateTimeToUtcIso(date, startTime, timezone);
    const startMs = new Date(startUtc).getTime();
    const endUtc = new Date(
      startMs + Number(durationMins) * 60_000
    ).toISOString();
    return { startUtc, endUtc };
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    const { startUtc, endUtc } = computeRange();
    await createBooking.mutateAsync({
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim() || undefined,
      customer_email: customerEmail.trim() || undefined,
      service_type: serviceType,
      urgency,
      issue_summary: issueSummary.trim() || undefined,
      start_at: startUtc,
      end_at: endUtc,
    });
    setCustomerName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setIssueSummary("");
    onOpenChange(false);
  };

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const { startUtc, endUtc } = computeRange();
    await createBlocked.mutateAsync({
      start_at: startUtc,
      end_at: endUtc,
      reason: blockReason.trim() || "Unavailable",
    });
    setBlockReason("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>Schedule or Block Time</DialogTitle>
          <DialogDescription>
            Times are in business timezone ({timezone}).
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="booking" className="mt-2">
          <TabsList className="grid w-full grid-cols-2 rounded-xl">
            <TabsTrigger value="booking">Manual Booking</TabsTrigger>
            <TabsTrigger value="block">Block Time</TabsTrigger>
          </TabsList>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="slot-date">Date</Label>
              <Input
                id="slot-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slot-time">Start</Label>
              <Input
                id="slot-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slot-dur">Duration</Label>
              <Select
                value={durationMins}
                onValueChange={(v) => v && setDurationMins(v)}
              >
                <SelectTrigger id="slot-dur" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30 min</SelectItem>
                  <SelectItem value="60">1 hour</SelectItem>
                  <SelectItem value="90">1.5 hours</SelectItem>
                  <SelectItem value="120">2 hours</SelectItem>
                  <SelectItem value="240">4 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <TabsContent value="booking" className="mt-4">
            <form onSubmit={handleCreateBooking} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="mb-name">Customer Name *</Label>
                <Input
                  id="mb-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Sarah Jenkins"
                  className="rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="mb-phone">Phone</Label>
                  <Input
                    id="mb-phone"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(512) 555-0142"
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mb-email">Email</Label>
                  <Input
                    id="mb-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="sarah@example.com"
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="mb-service">Service Type</Label>
                  <Select
                    value={serviceType}
                    onValueChange={(v) => v && setServiceType(v)}
                  >
                    <SelectTrigger id="mb-service" className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HVAC_SERVICES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mb-urgency">Urgency</Label>
                  <Select
                    value={urgency}
                    onValueChange={(v) => v && setUrgency(v as LeadUrgency)}
                  >
                    <SelectTrigger id="mb-urgency" className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="routine">Routine</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="emergency">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mb-notes">Issue Summary</Label>
                <Textarea
                  id="mb-notes"
                  rows={2}
                  value={issueSummary}
                  onChange={(e) => setIssueSummary(e.target.value)}
                  placeholder="AC blowing warm air..."
                  className="rounded-xl"
                />
              </div>

              <Button
                type="submit"
                disabled={createBooking.isPending}
                className="w-full rounded-xl font-semibold"
              >
                {createBooking.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Create Booking
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="block" className="mt-4">
            <form onSubmit={handleCreateBlock} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="bt-reason">Reason (optional)</Label>
                <Input
                  id="bt-reason"
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Team training / Vehicle maintenance"
                  className="rounded-xl"
                />
              </div>

              <Button
                type="submit"
                variant="secondary"
                disabled={createBlocked.isPending}
                className="w-full rounded-xl font-semibold"
              >
                {createBlocked.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Block This Time
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

interface BookingDetailDialogProps {
  booking: BookingDetail | null;
  onOpenChange: (open: boolean) => void;
  timezone: string;
}

export function BookingDetailDialog({
  booking,
  onOpenChange,
  timezone,
}: BookingDetailDialogProps) {
  const updateBooking = useUpdateOwnerBooking();
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");

  useEffect(() => {
    if (booking) {
      const dt = toBusinessDateTime(booking.start_at, timezone);
      setRescheduleDate(dt.toFormat("yyyy-MM-dd"));
      setRescheduleTime(dt.toFormat("HH:mm"));
    }
  }, [booking, timezone]);

  if (!booking) return null;

  const durationMs =
    new Date(booking.end_at).getTime() - new Date(booking.start_at).getTime();

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const startUtc = localDateTimeToUtcIso(
      rescheduleDate,
      rescheduleTime,
      timezone
    );
    const endUtc = new Date(
      new Date(startUtc).getTime() + Math.max(durationMs, 30 * 60_000)
    ).toISOString();

    await updateBooking.mutateAsync({
      id: booking.id,
      data: { start_at: startUtc, end_at: endUtc, status: "rescheduled" },
    });
    onOpenChange(false);
  };

  const handleCancel = async () => {
    await updateBooking.mutateAsync({
      id: booking.id,
      data: { status: "cancelled" },
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={Boolean(booking)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>{booking.customer_name}</DialogTitle>
          <DialogDescription>
            {booking.service_type} · Status:{" "}
            <span className="capitalize font-semibold">{booking.status}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3.5 text-sm">
          <div className="flex items-center gap-2 font-medium text-card-foreground">
            <Clock className="size-4 text-primary" />
            <span>
              {formatBookingDate(booking.start_at, timezone)} ·{" "}
              {formatBookingRange(booking.start_at, booking.end_at, timezone)}
            </span>
          </div>
          {booking.customer_phone && (
            <p className="text-xs text-muted-foreground">
              Phone:{" "}
              <a
                href={`tel:${booking.customer_phone}`}
                className="text-primary hover:underline"
              >
                {booking.customer_phone}
              </a>
            </p>
          )}
          {booking.issue_summary && (
            <p className="text-xs text-muted-foreground">
              Issue: {booking.issue_summary}
            </p>
          )}
        </div>

        {booking.status !== "cancelled" && (
          <form onSubmit={handleReschedule} className="space-y-3 pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Reschedule
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="rounded-xl"
              />
              <Input
                type="time"
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <Button
                type="button"
                variant="destructive"
                onClick={handleCancel}
                disabled={updateBooking.isPending}
                className="gap-1.5 rounded-xl"
              >
                <CalendarX2 className="size-4" />
                Cancel Booking
              </Button>

              <Button
                type="submit"
                disabled={updateBooking.isPending}
                className="rounded-xl font-semibold"
              >
                {updateBooking.isPending && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Save New Time
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
