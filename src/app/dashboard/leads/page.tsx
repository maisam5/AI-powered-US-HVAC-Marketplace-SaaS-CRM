"use client";

import { useState } from "react";
import { Kanban, Search, Table as TableIcon, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { KanbanBoard } from "@/components/dashboard/KanbanBoard";
import { LeadsTable } from "@/components/dashboard/LeadsTable";
import { KanbanSkeleton } from "@/components/shared/Skeletons";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { useOwnerLeads, useUpdateLeadStage } from "@/hooks/use-owner-leads";
import type { LeadStage } from "@/types/api";

export default function LeadsPage() {
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch } = useOwnerLeads({
    q: search.trim() || undefined,
  });
  const updateStage = useUpdateLeadStage();

  const leads = data?.items ?? [];

  const handleStageChange = (leadId: string, newStage: LeadStage) => {
    updateStage.mutate({ id: leadId, stage: newStage });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
            Leads Pipeline
          </h1>
          <p className="text-sm text-muted-foreground">
            Drag leads across stages or switch to table view.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-60">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads..."
              aria-label="Search leads"
              className="h-9 rounded-xl bg-card pl-9"
            />
          </div>

          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            <Button
              type="button"
              size="xs"
              variant={view === "kanban" ? "default" : "ghost"}
              onClick={() => setView("kanban")}
              className="gap-1.5 rounded-lg"
            >
              <Kanban className="size-3.5" aria-hidden="true" />
              Board
            </Button>
            <Button
              type="button"
              size="xs"
              variant={view === "table" ? "default" : "ghost"}
              onClick={() => setView("table")}
              className="gap-1.5 rounded-lg"
            >
              <TableIcon className="size-3.5" aria-hidden="true" />
              Table
            </Button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <KanbanSkeleton />
      ) : isError ? (
        <ErrorState
          title="Couldn't load leads"
          onRetry={() => refetch()}
        />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No leads found"
          description={
            search
              ? "Try a different search term."
              : "Leads captured from your AI booking chat will appear here."
          }
        />
      ) : view === "kanban" ? (
        <KanbanBoard leads={leads} onStageChange={handleStageChange} />
      ) : (
        <LeadsTable leads={leads} onStageChange={handleStageChange} />
      )}
    </div>
  );
}
