"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { BusinessSearchParams } from "@/types/api";

export function useBusinesses(params: BusinessSearchParams, enabled = true) {
  return useQuery({
    queryKey: ["businesses", params],
    queryFn: () => api.getBusinesses(params),
    enabled,
    staleTime: 30_000,
  });
}
