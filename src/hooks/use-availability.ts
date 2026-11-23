"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import type {
  AvailabilitySchedule,
  CreateBlockedTimePayload,
} from "@/types/api";

export function useAvailability() {
  return useQuery({
    queryKey: ["owner-availability"],
    queryFn: () => api.getAvailability(),
  });
}

export function useUpdateAvailability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AvailabilitySchedule) =>
      api.updateAvailability(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(["owner-availability"], updated);
      toast.success("Availability schedule saved");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useBlockedTimes() {
  return useQuery({
    queryKey: ["owner-blocked-times"],
    queryFn: () => api.getBlockedTimes(),
  });
}

export function useCreateBlockedTime() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateBlockedTimePayload) =>
      api.createBlockedTime(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["owner-blocked-times"] });
      queryClient.invalidateQueries({ queryKey: ["owner-bookings"] });
      toast.success("Blocked time added");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useDeleteBlockedTime() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.deleteBlockedTime(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["owner-blocked-times"] });
      queryClient.invalidateQueries({ queryKey: ["owner-bookings"] });
      toast.success("Blocked time removed");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
