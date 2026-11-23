"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Navigation, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGeolocation } from "@/hooks/use-geolocation";
import { cn } from "cn";

interface SearchBarProps {
  initialQuery?: string;
  onSearch?: (params: { q?: string; zip?: string; lat?: number; lng?: number }) => void;
  size?: "hero" | "compact";
  className?: string;
}

export function SearchBar({
  initialQuery = "",
  onSearch,
  size = "hero",
  className,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const { isLocating, locate } = useGeolocation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      if (onSearch) {
        onSearch({});
      } else {
        router.push("/search");
      }
      return;
    }

    const isZip = /^\d{5}$/.test(trimmed);
    if (onSearch) {
      onSearch(isZip ? { zip: trimmed } : { q: trimmed });
    } else {
      const qs = isZip
        ? `zip=${encodeURIComponent(trimmed)}`
        : `q=${encodeURIComponent(trimmed)}`;
      router.push(`/search?${qs}`);
    }
  };

  const handleUseLocation = async () => {
    const coords = await locate();
    if (!coords) {
      toast.error("Could not access your location. Please enter a ZIP or city.");
      return;
    }

    if (onSearch) {
      onSearch({ lat: coords.lat, lng: coords.lng });
    } else {
      router.push(
        `/search?lat=${coords.lat.toFixed(5)}&lng=${coords.lng.toFixed(5)}`
      );
    }
  };

  const isHero = size === "hero";

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "flex flex-col gap-2.5 sm:flex-row sm:items-center",
        isHero
          ? "rounded-2xl border border-border bg-card p-2 shadow-lg shadow-primary/5"
          : "rounded-xl border border-border bg-card p-1.5 shadow-xs",
        className
      )}
      role="search"
      aria-label="Search HVAC businesses by ZIP code or city"
    >
      <div className="relative flex-1">
        <MapPin
          className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-primary"
          aria-hidden="true"
        />
        <Input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter ZIP code or city (e.g., 78701 or Austin)"
          aria-label="ZIP code or city"
          className={cn(
            "border-0 bg-transparent pl-10 shadow-none focus-visible:ring-0",
            isHero ? "h-12 text-base" : "h-10 text-sm"
          )}
        />
      </div>

      <div className="flex items-center gap-2 px-1 sm:px-0">
        <Button
          type="button"
          variant="outline"
          onClick={handleUseLocation}
          disabled={isLocating}
          className={cn(
            "gap-1.5 rounded-xl border-border text-primary hover:bg-secondary/70",
            isHero ? "h-11 px-3.5" : "h-9 px-3 text-xs"
          )}
        >
          {isLocating ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Navigation className="size-4" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">
            {isLocating ? "Locating..." : "Use my location"}
          </span>
        </Button>

        <Button
          type="submit"
          className={cn(
            "gap-1.5 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold shadow-xs",
            isHero ? "h-11 px-6 text-base" : "h-9 px-4 text-sm"
          )}
        >
          <Search className="size-4" aria-hidden="true" />
          <span>Search</span>
        </Button>
      </div>
    </form>
  );
}
