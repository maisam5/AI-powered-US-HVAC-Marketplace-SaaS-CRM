import { DateTime } from "luxon";

export interface IcsBookingInput {
  id: string;
  businessName: string;
  businessAddress?: string;
  serviceType: string;
  startAt: string;
  endAt: string;
  description?: string;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsUtcStamp(iso: string): string {
  const dt = DateTime.fromISO(iso, { zone: "utc" }).toUTC();
  return dt.toFormat("yyyyMMdd'T'HHmmss'Z'");
}

export function buildBookingIcs(input: IcsBookingInput): string {
  const nowStamp = DateTime.utc().toFormat("yyyyMMdd'T'HHmmss'Z'");
  const startStamp = toIcsUtcStamp(input.startAt);
  const endStamp = toIcsUtcStamp(input.endAt);
  const summary = escapeIcsText(
    `${input.serviceType} - ${input.businessName}`
  );
  const location = escapeIcsText(input.businessAddress ?? "");
  const description = escapeIcsText(
    input.description ??
      `HVAC service appointment with ${input.businessName} (Booking #${input.id})`
  );

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HVACConnect//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:hvacconnect-${input.id}@hvacconnect.app`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:${summary}`,
    location ? `LOCATION:${location}` : "",
    `DESCRIPTION:${description}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}

export function downloadBookingIcs(input: IcsBookingInput): void {
  const icsContent = buildBookingIcs(input);
  const blob = new Blob([icsContent], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `hvac-booking-${input.id}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
