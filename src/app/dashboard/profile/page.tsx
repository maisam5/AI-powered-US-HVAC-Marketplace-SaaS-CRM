"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { ProfileForm } from "@/components/dashboard/ProfileForm";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { useOwnerBusiness } from "@/hooks/use-dashboard";

export default function ProfilePage() {
  const { data: business, isLoading, isError, refetch } = useOwnerBusiness();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
            Business Profile
          </h1>
          <p className="text-sm text-muted-foreground">
            Update how your business appears to homeowners on HVACConnect.
          </p>
        </div>

        {business?.slug && (
          <Link
            href={`/business/${business.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-primary shadow-xs hover:bg-secondary/50"
          >
            View Public Page
            <ExternalLink className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-[540px] w-full rounded-2xl" />
      ) : isError || !business ? (
        <ErrorState
          title="Couldn't load business profile"
          onRetry={() => refetch()}
        />
      ) : (
        <ProfileForm business={business} />
      )}
    </div>
  );
}
