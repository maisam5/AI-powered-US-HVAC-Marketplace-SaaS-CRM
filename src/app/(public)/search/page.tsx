"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { List, Map as MapIcon, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/marketplace/SearchBar";
import { FilterBar, type FilterValues } from "@/components/marketplace/FilterBar";
import { BusinessCard } from "@/components/marketplace/BusinessCard";
import { BusinessMap } from "@/components/marketplace/BusinessMap";
import { BusinessCardSkeleton } from "@/components/shared/Skeletons";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { useBusinesses } from "@/hooks/use-businesses";
import type { BusinessSearchParams } from "@/types/api";
import { cn } from "cn";

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const queryParams: BusinessSearchParams = useMemo(() => {
    const zip = searchParams.get("zip") || undefined;
    const city = searchParams.get("city") || undefined;
    const q = searchParams.get("q") || undefined;
    const latStr = searchParams.get("lat");
    const lngStr = searchParams.get("lng");
    const radiusStr = searchParams.get("radius");
    const service = searchParams.get("service") || undefined;
    const emergency = searchParams.get("emergency") === "true" || undefined;
    const ratingStr = searchParams.get("rating");

    return {
      zip,
      city,
      q,
      lat: latStr ? Number(latStr) : undefined,
      lng: lngStr ? Number(lngStr) : undefined,
      radius: radiusStr ? Number(radiusStr) : 25,
      service,
      emergency,
      rating: ratingStr ? Number(ratingStr) : undefined,
      page: 1,
    };
  }, [searchParams]);

  const filterValues: FilterValues = {
    service: queryParams.service ?? "",
    emergency: Boolean(queryParams.emergency),
    rating: queryParams.rating ? String(queryParams.rating) : "",
    radius: String(queryParams.radius ?? 25),
  };

  const updateUrlParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === undefined || v === "") {
          next.delete(k);
        } else {
          next.set(k, v);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `/search?${qs}` : "/search", { scroll: false });
    },
    [router, searchParams]
  );

  const handleSearch = (params: {
    q?: string;
    zip?: string;
    lat?: number;
    lng?: number;
  }) => {
    updateUrlParams({
      q: params.q,
      zip: params.zip,
      city: undefined,
      lat: params.lat !== undefined ? params.lat.toFixed(5) : undefined,
      lng: params.lng !== undefined ? params.lng.toFixed(5) : undefined,
    });
  };

  const handleFilterChange = (next: Partial<FilterValues>) => {
    updateUrlParams({
      service: "service" in next ? next.service : undefined,
      emergency:
        "emergency" in next
          ? next.emergency
            ? "true"
            : undefined
          : undefined,
      rating: "rating" in next ? next.rating : undefined,
      radius: "radius" in next ? next.radius : undefined,
    });
  };

  const handleResetFilters = () => {
    updateUrlParams({
      service: undefined,
      emergency: undefined,
      rating: undefined,
      radius: undefined,
    });
  };

  const { data, isLoading, isError, refetch } = useBusinesses(queryParams);
  const items = useMemo(() => {
    const raw = data?.items ?? [];
    if (queryParams.rating) {
      return raw.filter((b) => b.rating_avg >= queryParams.rating!);
    }
    return raw;
  }, [data?.items, queryParams.rating]);

  const mapCenter: [number, number] | undefined =
    queryParams.lat !== undefined && queryParams.lng !== undefined
      ? [queryParams.lat, queryParams.lng]
      : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Search + Filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1">
            <SearchBar
              initialQuery={queryParams.zip || queryParams.q || queryParams.city || ""}
              onSearch={handleSearch}
              size="compact"
            />
          </div>

          {/* Mobile List / Map Toggle */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <p className="text-sm font-medium text-muted-foreground">
              {isLoading ? "Searching..." : `${items.length} pros found`}
            </p>
            <div className="inline-flex rounded-xl border border-border bg-card p-1">
              <Button
                type="button"
                size="sm"
                variant={mobileView === "list" ? "default" : "ghost"}
                onClick={() => setMobileView("list")}
                className="gap-1.5 rounded-lg"
              >
                <List className="size-4" aria-hidden="true" />
                List
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mobileView === "map" ? "default" : "ghost"}
                onClick={() => setMobileView("map")}
                className="gap-1.5 rounded-lg"
              >
                <MapIcon className="size-4" aria-hidden="true" />
                Map
              </Button>
            </div>
          </div>
        </div>

        <FilterBar
          values={filterValues}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
        />
      </div>

      {/* Split Layout */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Left: Results List */}
        <div
          className={cn(
            "space-y-4 lg:col-span-6 xl:col-span-6 lg:max-h-[calc(100vh-230px)] lg:overflow-y-auto lg:pr-2",
            mobileView === "map" ? "hidden lg:block" : "block"
          )}
        >
          <div className="hidden items-center justify-between lg:flex">
            <p className="text-sm font-medium text-muted-foreground">
              {isLoading
                ? "Searching HVAC contractors..."
                : `Showing ${items.length} ${
                    items.length === 1 ? "contractor" : "contractors"
                  }`}
            </p>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <BusinessCardSkeleton key={i} />
              ))}
            </div>
          ) : isError ? (
            <ErrorState
              title="Search failed"
              message="We couldn't load HVAC contractors right now."
              onRetry={() => refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No matching HVAC pros found"
              description="Try expanding your search radius, clearing filters, or searching a nearby ZIP code."
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetFilters}
                  className="rounded-xl"
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-4 pb-6">
              {items.map((biz) => (
                <BusinessCard
                  key={biz.id}
                  business={biz}
                  isHighlighted={biz.id === highlightedId}
                  onHover={setHighlightedId}
                />
              ))}
            </div>
          )}
        </div>

        {/*Map */}
        <div
          className={cn(
            "lg:col-span-6 xl:col-span-6",
            mobileView === "list" ? "hidden lg:block" : "block"
          )}
        >
          <div className="h-[65vh] overflow-hidden rounded-2xl border border-border bg-card shadow-xs lg:sticky lg:top-22 lg:h-[calc(100vh-230px)]">
            <BusinessMap
              businesses={items}
              highlightedId={highlightedId}
              center={mapCenter}
              className="h-full w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-4">
          <BusinessCardSkeleton />
          <BusinessCardSkeleton />
          <BusinessCardSkeleton />
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
