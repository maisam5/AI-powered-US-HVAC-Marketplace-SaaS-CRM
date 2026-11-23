import type { LeadStage, LeadUrgency } from "@/types/api";

export const HVAC_SERVICES = [
  "AC Repair",
  "Heating",
  "Installation",
  "Maintenance",
  "24/7 Emergency",
  "Duct Cleaning",
  "Heat Pump",
  "Thermostat",
] as const;

export const PRIMARY_SERVICE_CHIPS = [
  "AC Repair",
  "Heating",
  "Installation",
  "Maintenance",
  "24/7 Emergency",
] as const;

export const LEAD_STAGES: { value: LeadStage; label: string; color: string }[] = [
  { value: "new", label: "New", color: "bg-teal-50 text-teal-800 border-teal-200" },
  { value: "contacted", label: "Contacted", color: "bg-sky-50 text-sky-800 border-sky-200" },
  { value: "booked", label: "Booked", color: "bg-amber-50 text-amber-800 border-amber-200" },
  { value: "completed", label: "Completed", color: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  { value: "cancelled", label: "Cancelled", color: "bg-slate-100 text-slate-600 border-slate-200" },
];

export const URGENCY_META: Record<
  LeadUrgency,
  { label: string; className: string }
> = {
  emergency: {
    label: "Emergency",
    className: "bg-red-50 text-red-700 border-red-200",
  },
  urgent: {
    label: "Urgent",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  routine: {
    label: "Routine",
    className: "bg-teal-50 text-teal-700 border-teal-200",
  },
};

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const US_TIMEZONES = [
  { value: "America/New_York", label: "Eastern (ET)" },
  { value: "America/Chicago", label: "Central (CT)" },
  { value: "America/Denver", label: "Mountain (MT)" },
  { value: "America/Phoenix", label: "Arizona (MST)" },
  { value: "America/Los_Angeles", label: "Pacific (PT)" },
  { value: "America/Anchorage", label: "Alaska (AKT)" },
  { value: "Pacific/Honolulu", label: "Hawaii (HT)" },
] as const;
