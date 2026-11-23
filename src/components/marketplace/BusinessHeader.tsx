import Image from "next/image";
import { CheckCircle2, Clock, MapPin, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BusinessDetail } from "@/types/api";

interface BusinessHeaderProps {
  business: BusinessDetail;
}

export function BusinessHeader({ business }: BusinessHeaderProps) {
  const initials = business.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-secondary/60 text-2xl font-bold text-primary">
          {business.logo_url ? (
            <Image
              src={business.logo_url}
              alt={`${business.name} logo`}
              fill
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl">
              {business.name}
            </h1>
            {business.is_24x7 && (
              <Badge className="gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-50">
                <Clock className="size-3.5" aria-hidden="true" />
                24/7 Emergency Service
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-semibold text-card-foreground">
              <Star
                className="size-4 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
              {business.rating_avg.toFixed(1)}
              <span className="font-normal text-muted-foreground">
                ({business.review_count} verified reviews)
              </span>
            </span>

            <span className="inline-flex items-center gap-1">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              {business.city}, {business.state} {business.zip}
            </span>

            <span className="inline-flex items-center gap-1 text-primary font-medium">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Instant AI Booking
            </span>
          </div>

          {business.description && (
            <p className="pt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {business.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
