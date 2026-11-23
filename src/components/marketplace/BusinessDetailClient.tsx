"use client";

import Link from "next/link";
import { ArrowLeft, MapPin, Wrench } from "lucide-react";
import { useBusiness } from "@/hooks/use-business";
import { BusinessHeader } from "@/components/marketplace/BusinessHeader";
import { ContactCard } from "@/components/marketplace/ContactCard";
import { HoursList } from "@/components/marketplace/HoursList";
import { ReviewsList } from "@/components/marketplace/ReviewsList";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { BusinessDetailSkeleton } from "@/components/shared/Skeletons";
import { ErrorState } from "@/components/shared/ErrorState";
import { Badge } from "@/components/ui/badge";

interface BusinessDetailClientProps {
  slug: string;
}

export function BusinessDetailClient({ slug }: BusinessDetailClientProps) {
  const { data: business, isLoading, isError, refetch } = useBusiness(slug);

  if (isLoading) {
    return <BusinessDetailSkeleton />;
  }

  if (isError || !business) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <ErrorState
          title="Business not found"
          message="We couldn't load this HVAC contractor's profile. It may have been removed or is temporarily unavailable."
          onRetry={() => refetch()}
        />
        <div className="mt-6 text-center">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to search
          </Link>
        </div>
      </div>
    );
  }

  const fullAddress = `${business.address}, ${business.city}, ${business.state} ${business.zip}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HVACBusiness",
    name: business.name,
    description: business.description || undefined,
    telephone: business.phone,
    email: business.email,
    image: business.logo_url || undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: business.address,
      addressLocality: business.city,
      addressRegion: business.state,
      postalCode: business.zip,
      addressCountry: "US",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: business.lat,
      longitude: business.lng,
    },
    aggregateRating:
      business.review_count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: business.rating_avg,
            reviewCount: business.review_count,
          }
        : undefined,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mb-5">
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to search results
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Business Info */}
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          <BusinessHeader business={business} />

          {/* Services & Service Area */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-card-foreground">
                <Wrench className="size-5 text-primary" aria-hidden="true" />
                Services Offered
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {business.services.map((svc) => (
                  <Badge
                    key={svc}
                    variant="secondary"
                    className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-card-foreground"
                  >
                    {svc}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-card-foreground">
                <MapPin className="size-5 text-primary" aria-hidden="true" />
                Service Area
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Serving within{" "}
                <span className="font-semibold text-card-foreground">
                  {business.radius_miles} miles
                </span>{" "}
                of {business.city}, {business.state}.
              </p>
              {business.service_zips.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {business.service_zips.slice(0, 12).map((zip) => (
                    <span
                      key={zip}
                      className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-xs text-muted-foreground"
                    >
                      {zip}
                    </span>
                  ))}
                  {business.service_zips.length > 12 && (
                    <span className="px-1.5 py-0.5 text-xs text-muted-foreground">
                      +{business.service_zips.length - 12} more ZIPs
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <HoursList
            hours={business.hours}
            timezone={business.timezone}
            is24x7={business.is_24x7}
          />

          <ContactCard business={business} />

          <ReviewsList reviews={business.reviews} />
        </div>

        {/* Right: AI Booking Chat Widget */}
        <div className="lg:col-span-5 xl:col-span-4">
          <ChatWidget
            businessSlug={business.slug}
            businessName={business.name}
            businessAddress={fullAddress}
            timezone={business.timezone}
          />
        </div>
      </div>
    </div>
  );
}
