"use client";

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LEAD_STAGES } from "@/lib/constants";
import type { DashboardLeadStageCount } from "@/types/api";

const STAGE_COLORS: Record<string, string> = {
  new: "#0F766E",
  contacted: "#0EA5E9",
  booked: "#F59E0B",
  completed: "#10B981",
  cancelled: "#94A3B8",
};

interface LeadsByStageChartProps {
  data: DashboardLeadStageCount[];
}

export function LeadsByStageChart({ data }: LeadsByStageChartProps) {
  const chartData = LEAD_STAGES.map((stage) => {
    const match = data.find((d) => d.stage === stage.value);
    return {
      stage: stage.value,
      label: stage.label,
      count: match?.count ?? 0,
    };
  });

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-card-foreground">
          Leads by Pipeline Stage
        </h2>
        <p className="text-xs text-muted-foreground">
          Current distribution across your CRM stages
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
          >
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: "#44605D" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12, fill: "#44605D" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid #CCFBF1",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={44}>
              {chartData.map((entry) => (
                <Cell
                  key={entry.stage}
                  fill={STAGE_COLORS[entry.stage] ?? "#0F766E"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
