"use client";

import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UrgencyBadge } from "@/components/shared/UrgencyBadge";
import { LEAD_STAGES } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/time";
import type { LeadStage, LeadSummary } from "@/types/api";

interface LeadsTableProps {
  leads: LeadSummary[];
  onStageChange: (leadId: string, newStage: LeadStage) => void;
}

export function LeadsTable({ leads, onStageChange }: LeadsTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>Service</TableHead>
            <TableHead>Urgency</TableHead>
            <TableHead>Stage</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => (
            <TableRow key={lead.id}>
              <TableCell>
                <div>
                  <Link
                    href={`/dashboard/leads/${lead.id}`}
                    className="font-semibold text-card-foreground hover:text-primary hover:underline"
                  >
                    {lead.customer_name}
                  </Link>
                  {lead.issue_summary && (
                    <p className="max-w-xs truncate text-xs text-muted-foreground">
                      {lead.issue_summary}
                    </p>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-sm">
                {lead.service_type || "General HVAC"}
              </TableCell>
              <TableCell>
                <UrgencyBadge urgency={lead.urgency} />
              </TableCell>
              <TableCell>
                <Select
                  value={lead.stage}
                  onValueChange={(val) => {
                    if (val) onStageChange(lead.id, val as LeadStage);
                  }}
                >
                  <SelectTrigger className="h-8 w-32 rounded-lg text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_STAGES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {formatRelativeTime(lead.created_at)}
              </TableCell>
              <TableCell className="text-right">
                <Link
                  href={`/dashboard/leads/${lead.id}`}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  View
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
