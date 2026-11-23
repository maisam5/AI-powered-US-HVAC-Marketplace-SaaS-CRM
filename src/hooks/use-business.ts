"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useBusiness(slug: string) {
  return useQuery({
    queryKey: ["business", slug],
    queryFn: () => api.getBusinessBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 60_000,
  });
}

export function useBooking(id: string, token: string) {
  return useQuery({
    queryKey: ["booking", id, token],
    queryFn: () => api.getBookingByToken(id, token),
    enabled: Boolean(id && token),
    retry: 1,
  });
}
