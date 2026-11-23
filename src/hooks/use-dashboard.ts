"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import type { UpdateBusinessPayload } from "@/types/api";

export function useDashboard() {
  return useQuery({
    queryKey: ["owner-dashboard"],
    queryFn: () => api.getDashboard(),
  });
}

export function useOwnerSubscription() {
  return useQuery({
    queryKey: ["owner-subscription"],
    queryFn: () => api.getOwnerSubscription(),
  });
}

export function useActivateSubscription() {
  return useMutation({
    mutationFn: () => api.startStripeCheckout(),
    onSuccess: (data) => {
      if (data.url) {
        window.location.assign(data.url);
      }
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useVerifyStripeCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sessionId: string) => api.verifyStripeCheckout(sessionId),
    onSuccess: (data) => {
      queryClient.setQueryData(["owner-subscription"], data);
      toast.success("Payment confirmed! Annual subscription is now active.");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useOwnerBusiness() {
  return useQuery({
    queryKey: ["owner-business"],
    queryFn: () => api.getOwnerBusiness(),
  });
}

export function useUpdateOwnerBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateBusinessPayload) =>
      api.updateOwnerBusiness(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(["owner-business"], updated);
      queryClient.invalidateQueries({ queryKey: ["owner-dashboard"] });
      toast.success("Business profile saved");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useAdminBusinesses(
  status: "all" | "pending" | "approved" | "suspended" | "rejected" = "all",
  q?: string
) {
  return useQuery({
    queryKey: ["admin-businesses", status, q],
    queryFn: () => api.getAdminBusinesses(status, q),
  });
}

export function useUpdateAdminBusinessStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "approved" | "suspended" | "rejected" | "pending";
    }) => api.updateAdminBusinessStatus(id, status),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin-businesses"] });
      queryClient.invalidateQueries({ queryKey: ["businesses"] });
      const label =
        vars.status === "approved"
          ? "Business approved"
          : vars.status === "suspended"
            ? "Business suspended"
            : "Business status updated";
      toast.success(label);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin-users"],
    queryFn: () => api.getAdminUsers(),
  });
}

export function useUpdateAdminUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: "owner" | "admin" }) =>
      api.updateAdminUserRole(id, role),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success(`User role updated to ${vars.role}`);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
