"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";
import type {
  LeadDetail,
  LeadStage,
  LeadsResponse,
  UpdateLeadPayload,
} from "@/types/api";

export function useOwnerLeads(params: { stage?: string; q?: string } = {}) {
  return useQuery({
    queryKey: ["owner-leads", params],
    queryFn: () => api.getOwnerLeads(params),
  });
}

export function useOwnerLead(id: string) {
  return useQuery({
    queryKey: ["owner-lead", id],
    queryFn: () => api.getOwnerLeadById(id),
    enabled: Boolean(id),
  });
}

export function useUpdateLeadStage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: LeadStage }) =>
      api.updateOwnerLead(id, { stage }),

    onMutate: async ({ id, stage }) => {
      await queryClient.cancelQueries({ queryKey: ["owner-leads"] });
      const previous = queryClient.getQueriesData<LeadsResponse>({
        queryKey: ["owner-leads"],
      });

      queryClient.setQueriesData<LeadsResponse>(
        { queryKey: ["owner-leads"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map((lead) =>
              lead.id === id ? { ...lead, stage } : lead
            ),
          };
        }
      );

      return { previous };
    },

    onError: (err, _vars, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          queryClient.setQueryData(key, data);
        }
      }
      toast.error(getErrorMessage(err));
    },

    onSettled: (_data, _err, vars) => {
      queryClient.invalidateQueries({ queryKey: ["owner-leads"] });
      queryClient.invalidateQueries({ queryKey: ["owner-lead", vars.id] });
      queryClient.invalidateQueries({ queryKey: ["owner-dashboard"] });
    },
  });
}

export function useUpdateLead(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateLeadPayload) =>
      api.updateOwnerLead(id, payload),
    onSuccess: (updated: LeadDetail) => {
      queryClient.setQueryData(["owner-lead", id], updated);
      queryClient.invalidateQueries({ queryKey: ["owner-leads"] });
      queryClient.invalidateQueries({ queryKey: ["owner-dashboard"] });
      toast.success("Lead updated");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}
