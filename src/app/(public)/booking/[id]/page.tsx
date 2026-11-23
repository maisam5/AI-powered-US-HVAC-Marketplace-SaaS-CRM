"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  ArrowLeft,
  Wrench,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { useBooking } from "@/hooks/use-business";
import { downloadBookingIcs } from "@/lib/ics";
import { formatBookingDate, formatBookingRange } from "@/lib/time";
import { cn } from "cn";

function BookingConfirmationContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = params.id;
  const token = searchParams.get("token") ?? "";

  const { data: booking, isLoading, isError, refetch } = useBooking(id, token);

  if (!token) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <ErrorState
          title="Missing booking token"
          message="This confirmation link is incomplete. Please use the full link provided after booking."
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 space-y-4">
        <Skeleton className="h-12 w-72 mx-auto rounded-xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <ErrorState
          title="Booking not found"
          message="We could not verify this booking. Check your confirmation link or contact the HVAC business."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const handleAddToCalendar = () => {
    downloadBookingIcs({
      id: booking.id,
      businessName: booking.business_name,
      businessAddress: booking.business_address,
      serviceType: booking.service_type,
      startAt: booking.start_at,
      endAt: booking.end_at,
      description: booking.issue_summary ?? undefined,
    });
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-border bg-card p-6 shadow-md sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
            <CheckCircle2 className="size-8" aria-hidden="true" />
          </div>
          <Badge className="mt-4 rounded-full border border-primary/20 bg-secondary text-primary hover:bg-secondary capitalize">
            {booking.status}
          </Badge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl">
            Booking Confirmed
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Confirmation #{booking.id.slice(0, 8).toUpperCase()}
          </p>
        </div>

        <div className="mt-8 divide-y divide-border rounded-2xl border border-border bg-background/60 px-5">
          <div className="flex items-start gap-3 py-4">
            <Clock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Date &amp; Time
              </p>
              <p className="text-sm font-semibold text-card-foreground">
                {formatBookingDate(booking.start_at, booking.business_timezone)}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatBookingRange(
                  booking.start_at,
                  booking.end_at,
                  booking.business_timezone
                )}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-4">
            <Wrench className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Service &amp; Provider
              </p>
              <p className="text-sm font-semibold text-card-foreground">
                {booking.service_type} — {booking.business_name}
              </p>
              {booking.issue_summary && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {booking.issue_summary}
                </p>
              )}
            </div>
          </div>

          {booking.business_address && (
            <div className="flex items-start gap-3 py-4">
              <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Business Address
                </p>
                <p className="text-sm font-medium text-card-foreground">
                  {booking.business_address}
                </p>
              </div>
            </div>
          )}

          {booking.business_phone && (
            <div className="flex items-start gap-3 py-4">
              <Phone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Contractor Phone
                </p>
                <a
                  href={`tel:${booking.business_phone}`}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  {booking.business_phone}
                </a>
              </div>
            </div>
          )}
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            type="button"
            size="lg"
            onClick={handleAddToCalendar}
            className="gap-2 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
          >
            <CalendarPlus className="size-4" aria-hidden="true" />
            Add to calendar (.ics)
          </Button>

          <Link
            href={`/business/${booking.business_slug}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "gap-2 rounded-xl"
            )}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to business
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function BookingConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-12">
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      }
    >
      <BookingConfirmationContent />
    </Suspense>
  );
}
