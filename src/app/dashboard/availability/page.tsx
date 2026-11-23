"use client";

import { AvailabilityEditor } from "@/components/dashboard/AvailabilityEditor";
import { BlockedTimesList } from "@/components/dashboard/BlockedTimesList";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { useAvailability, useBlockedTimes } from "@/hooks/use-availability";

export default function AvailabilityPage() {
  const availability = useAvailability();
  const blockedTimes = useBlockedTimes();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
          Availability &amp; Hours
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure your weekly schedule, appointment slot duration, and
          blocked-off times.
        </p>
      </div>

      {availability.isLoading ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : availability.isError || !availability.data ? (
        <ErrorState
          title="Couldn't load availability schedule"
          onRetry={() => availability.refetch()}
        />
      ) : (
        <AvailabilityEditor initialData={availability.data} />
      )}

      {blockedTimes.isLoading ? (
        <Skeleton className="h-56 w-full rounded-2xl" />
      ) : blockedTimes.isError ? (
        <ErrorState
          title="Couldn't load blocked times"
          onRetry={() => blockedTimes.refetch()}
        />
      ) : (
        <BlockedTimesList
          items={blockedTimes.data?.items ?? []}
          timezone={availability.data?.timezone || "America/New_York"}
        />
      )}
    </div>
  );
}
