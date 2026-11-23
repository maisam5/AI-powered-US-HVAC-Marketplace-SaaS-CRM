import { DateTime } from "luxon";

const DEFAULT_TZ = "America/New_York";

export function toBusinessDateTime(isoUtc: string, timezone?: string): DateTime {
  const tz = timezone || DEFAULT_TZ;
  const dt = DateTime.fromISO(isoUtc, { zone: "utc" }).setZone(tz);
  return dt.isValid ? dt : DateTime.fromISO(isoUtc).setZone(tz);
}

export function formatBookingDate(isoUtc: string, timezone?: string): string {
  return toBusinessDateTime(isoUtc, timezone).toFormat("EEE, MMM d, yyyy");
}

export function formatBookingTime(isoUtc: string, timezone?: string): string {
  return toBusinessDateTime(isoUtc, timezone).toFormat("h:mm a");
}

export function formatBookingRange(
  startIso: string,
  endIso: string,
  timezone?: string
): string {
  const tz = timezone || DEFAULT_TZ;
  const start = toBusinessDateTime(startIso, tz);
  const end = toBusinessDateTime(endIso, tz);
  const zoneAbbr = start.toFormat("ZZZZ");
  return `${start.toFormat("h:mm a")} – ${end.toFormat("h:mm a")} ${zoneAbbr}`;
}

export function formatDateTimeShort(isoUtc: string, timezone?: string): string {
  return toBusinessDateTime(isoUtc, timezone).toFormat("MMM d, h:mm a");
}

export function formatRelativeTime(isoUtc: string): string {
  const dt = DateTime.fromISO(isoUtc, { zone: "utc" });
  if (!dt.isValid) return "";
  return dt.toRelative() ?? dt.toFormat("MMM d, yyyy");
}

export function formatTime24to12(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function localDateTimeToUtcIso(
  dateStr: string,
  timeStr: string,
  timezone?: string
): string {
  const tz = timezone || DEFAULT_TZ;
  const dt = DateTime.fromISO(`${dateStr}T${timeStr}`, { zone: tz });
  return dt.toUTC().toISO() ?? new Date(`${dateStr}T${timeStr}`).toISOString();
}
