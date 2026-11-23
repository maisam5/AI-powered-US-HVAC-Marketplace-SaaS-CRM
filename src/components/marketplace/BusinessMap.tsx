"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { BusinessSummary } from "@/types/api";

const BusinessMapInner = dynamic(() => import("./BusinessMapInner"), {
  ssr: false,
  loading: () => (
    <Skeleton className="h-full w-full rounded-2xl bg-secondary/40" />
  ),
});

interface BusinessMapProps {
  businesses: BusinessSummary[];
  highlightedId?: string | null;
  center?: [number, number];
  zoom?: number;
  className?: string;
}

export function BusinessMap(props: BusinessMapProps) {
  return <BusinessMapInner {...props} />;
}
