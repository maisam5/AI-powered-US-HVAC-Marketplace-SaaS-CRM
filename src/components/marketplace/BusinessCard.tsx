"use client";

import Link from "next/link";
import Image from "next/image";
import { MapPin, Star, Clock, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BusinessSummary } from "@/types/api";
import { cn } from "cn";

interface BusinessCardProps {
  business: BusinessSummary;
  isHighlighted?: boolean;
  onHover?: (id: string | null) => void;
}

export function BusinessCard({
  business,
  isHighlighted = false,
  onHover,
}: BusinessCardProps) {
  const initials = business.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <article
      onMouseEnter={() => onHover?.(business.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cn(
        "group relative rounded-2xl border bg-card p-5 transition-all duration-200",
        isHighlighted
          ? "border-primary shadow-md ring-2 ring-primary/20"
          : "border-border shadow-xs hover:border-primary/40 hover:shadow-md"
      )}
    >
      <div className="flex items-start gap-4">
        <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-secondary/60 text-base font-bold text-primary">
          {business.logo_url ? (
            <Image
              src={business.logo_url}
              alt={`${business.name} logo`}
              fill
              sizes="56px"
              className="object-cover"
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link
              href={`/business/${business.slug}`}
              className="text-base font-semibold text-card-foreground transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:underline"
            >
              {business.name}
            </Link>

            {business.is_24x7 && (
              <Badge className="gap-1 rounded-full border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-50">
                <Clock className="size-3" aria-hidden="true" />
                24/7 Emergency
              </Badge>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium text-card-foreground">
              <Star
                className="size-3.5 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
              {business.rating_avg.toFixed(1)}
              <span className="font-normal text-muted-foreground">
                ({business.review_count} reviews)
              </span>
            </span>

            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5 text-primary" aria-hidden="true" />
              {business.city}, {business.state}
              {business.distance_miles != null && (
                <span className="text-primary font-medium">
                  · {business.distance_miles.toFixed(1)} mi
                </span>
              )}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {business.services.slice(0, 4).map((svc) => (
              <span
                key={svc}
                className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-muted-foreground border border-border"
              >
                {svc}
              </span>
            ))}
            {business.services.length > 4 && (
              <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
                +{business.services.length - 4} more
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end border-t border-border/60 pt-3">
        <Link
          href={`/business/${business.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-transform group-hover:translate-x-0.5"
        >
          View &amp; Book with AI
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
