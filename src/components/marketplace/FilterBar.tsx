"use client";

import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HVAC_SERVICES } from "@/lib/constants";

export interface FilterValues {
  service: string;
  emergency: boolean;
  rating: string;
  radius: string;
}

interface FilterBarProps {
  values: FilterValues;
  onChange: (next: Partial<FilterValues>) => void;
  onReset: () => void;
}

export function FilterBar({ values, onChange, onReset }: FilterBarProps) {
  const hasFilters =
    Boolean(values.service) ||
    values.emergency ||
    Boolean(values.rating) ||
    values.radius !== "25";

  return (
    <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <SlidersHorizontal className="size-3.5 text-primary" aria-hidden="true" />
          <span>Filters</span>
        </div>

        {/* Service type */}
        <Select
          value={values.service || "all"}
          onValueChange={(val) =>
            onChange({ service: !val || val === "all" ? "" : val })
          }
        >
          <SelectTrigger
            aria-label="Filter by service type"
            className="h-9 min-w-[140px] rounded-xl bg-background/70"
          >
            <SelectValue placeholder="All services" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All services</SelectItem>
            {HVAC_SERVICES.map((svc) => (
              <SelectItem key={svc} value={svc}>
                {svc}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Minimum Rating */}
        <Select
          value={values.rating || "all"}
          onValueChange={(val) =>
            onChange({ rating: !val || val === "all" ? "" : val })
          }
        >
          <SelectTrigger
            aria-label="Filter by minimum rating"
            className="h-9 min-w-[125px] rounded-xl bg-background/70"
          >
            <SelectValue placeholder="Any rating" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any rating</SelectItem>
            <SelectItem value="4.5">4.5+ stars</SelectItem>
            <SelectItem value="4">4.0+ stars</SelectItem>
            <SelectItem value="3.5">3.5+ stars</SelectItem>
          </SelectContent>
        </Select>

        {/* Radius */}
        <Select
          value={values.radius || "25"}
          onValueChange={(val) => onChange({ radius: val || "25" })}
        >
          <SelectTrigger
            aria-label="Filter by distance radius"
            className="h-9 min-w-[125px] rounded-xl bg-background/70"
          >
            <SelectValue placeholder="Within 25 mi" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">Within 10 mi</SelectItem>
            <SelectItem value="25">Within 25 mi</SelectItem>
            <SelectItem value="50">Within 50 mi</SelectItem>
            <SelectItem value="100">Within 100 mi</SelectItem>
          </SelectContent>
        </Select>

        {/* 24/7 Emergency Switch */}
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-1.5">
          <Switch
            id="filter-emergency"
            checked={values.emergency}
            onCheckedChange={(checked) => onChange({ emergency: checked })}
          />
          <Label
            htmlFor="filter-emergency"
            className="cursor-pointer text-xs font-semibold text-amber-900"
          >
            24/7 Emergency
          </Label>
        </div>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="ml-auto gap-1 text-xs text-muted-foreground hover:text-card-foreground"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
