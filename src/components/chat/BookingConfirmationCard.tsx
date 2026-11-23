"use client";

import Link from "next/link";
import { CalendarPlus, CheckCircle2, ExternalLink, MapPin, Clock } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { downloadBookingIcs } from "@/lib/ics";
import { formatBookingDate, formatBookingRange } from "@/lib/time";
import type { ChatBookingResult } from "@/types/api";
import { cn } from "cn";

interface BookingConfirmationCardProps {
  booking: ChatBookingResult;
  businessName: string;
  businessAddress: string;
  timezone: string;
}

export function BookingConfirmationCard({
  booking,
  businessName,
  businessAddress,
  timezone,
}: BookingConfirmationCardProps) {
  const bookingUrl = `/booking/${booking.id}?token=${encodeURIComponent(
    booking.token
  )}`;

  const handleDownloadIcs = () => {
    downloadBookingIcs({
      id: booking.id,
      businessName,
      businessAddress,
      serviceType: "HVAC Service Appointment",
      startAt: booking.start_at,
      endAt: booking.end_at,
    });
  };

  return (
    <div className="mt-2.5 rounded-2xl border border-primary/30 bg-card p-4 shadow-sm space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
        <span className="text-sm font-bold text-card-foreground">
          Appointment Confirmed!
        </span>
      </div>

      <div className="space-y-1.5 text-xs text-muted-foreground">
        <p className="font-semibold text-card-foreground">{businessName}</p>
        <p className="flex items-center gap-1.5">
          <Clock className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>
            {formatBookingDate(booking.start_at, timezone)} ·{" "}
            {formatBookingRange(booking.start_at, booking.end_at, timezone)}
          </span>
        </p>
        <p className="flex items-start gap-1.5">
          <MapPin className="size-3.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <span>{businessAddress}</span>
        </p>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleDownloadIcs}
          className="gap-1.5 rounded-xl text-xs"
        >
          <CalendarPlus className="size-3.5" aria-hidden="true" />
          Add to calendar
        </Button>

        <Link
          href={bookingUrl}
          className={cn(
            buttonVariants({ size: "sm", variant: "default" }),
            "gap-1.5 rounded-xl text-xs"
          )}
        >
          View booking
          <ExternalLink className="size-3" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
