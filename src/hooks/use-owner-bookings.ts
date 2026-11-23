"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import type { CreateBookingPayload, UpdateBookingPayload } from "@/types/api";

export function useOwnerBookings(from: string, to: string) {
  return useQuery({
    queryKey: ["owner-bookings", from, to],
    queryFn: () => api.getOwnerBookings(from, to),
    enabled: Boolean(from && to),
  });
}

export function useCreateOwnerBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateBookingPayload) =>
      api.createOwnerBooking(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["owner-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["owner-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["owner-leads"] });
      toast.success("Booking created");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useUpdateOwnerBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateBookingPayload }) =>
      api.updateOwnerBooking(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["owner-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["owner-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["owner-leads"] });
      toast.success("Booking updated");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
