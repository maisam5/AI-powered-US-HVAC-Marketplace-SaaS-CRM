"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { LEAD_STAGES } from "@/lib/constants";
import type { LeadStage, LeadSummary } from "@/types/api";
import { LeadCard } from "./LeadCard";
import { cn } from "cn";

interface KanbanColumnProps {
  stage: (typeof LEAD_STAGES)[number];
  leads: LeadSummary[];
}

function KanbanColumn({ stage, leads }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: stage.value,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[380px] flex-col rounded-2xl border bg-background/70 p-3 transition-colors",
        isOver ? "border-primary bg-secondary/30" : "border-border"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <span
          className={cn(
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
            stage.color
          )}
        >
          {stage.label}
        </span>
        <span className="text-xs font-semibold text-muted-foreground">
          {leads.length}
        </span>
      </div>

      <div className="flex-1 space-y-2.5">
        {leads.length === 0 ? (
          <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-border/80 text-xs text-muted-foreground">
            Drop lead here
          </div>
        ) : (
          leads.map((lead) => <LeadCard key={lead.id} lead={lead} />)
        )}
      </div>
    </div>
  );
}

interface KanbanBoardProps {
  leads: LeadSummary[];
  onStageChange: (leadId: string, newStage: LeadStage) => void;
}

export function KanbanBoard({ leads, onStageChange }: KanbanBoardProps) {
  const [activeLead, setActiveLead] = useState<LeadSummary | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const handleDragStart = (event: DragStartEvent) => {
    const lead = leads.find((l) => l.id === event.active.id);
    if (lead) setActiveLead(lead);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveLead(null);
    const { active, over } = event;
    if (!over) return;

    const leadId = String(active.id);
    const newStage = String(over.id) as LeadStage;
    const current = leads.find((l) => l.id === leadId);
    if (!current || current.stage === newStage) return;

    onStageChange(leadId, newStage);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {LEAD_STAGES.map((stage) => (
          <KanbanColumn
            key={stage.value}
            stage={stage}
            leads={leads.filter((l) => l.stage === stage.value)}
          />
        ))}
      </div>

      <DragOverlay>
        {activeLead ? <LeadCard lead={activeLead} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
