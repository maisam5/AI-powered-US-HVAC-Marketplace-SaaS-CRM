import { DateTime } from "luxon";
import { and, eq, gte, lte, ne } from "drizzle-orm";
import { db, schema } from "@/db";

export interface AvailabilityRuleInput {
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
  startTime: string; // "08:00"
  endTime: string; // "17:00"
  slotMinutes: number;
  maxParallelJobs: number;
}

export interface TimeRangeInput {
  startAt: Date;
  endAt: Date;
}

export interface ComputedSlot {
  startUtc: string;
  endUtc: string;
  label: string;
}

function luxonWeekdayToZeroSun(weekday: number): number {
  // Luxon weekday: 1 = Monday .. 7 = Sunday -> convert to 0 = Sunday .. 6 = Saturday
  return weekday === 7 ? 0 : weekday;
}

function rangesOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number
): boolean {
  return aStartMs < bEndMs && aEndMs > bStartMs;
}

/**
 * Pure slot computation in the business timezone.
 * Excludes blocked times, full booking capacity, past slots, and < 2h lead time.
 */
export function computeAvailableSlots(params: {
  timezone: string;
  rules: AvailabilityRuleInput[];
  blockedTimes: TimeRangeInput[];
  existingBookings: TimeRangeInput[];
  fromDate: Date;
  toDate: Date;
  now?: Date;
}): ComputedSlot[] {
  const tz = params.timezone || "America/Chicago";
  const nowDt = DateTime.fromJSDate(params.now ?? new Date(), { zone: "utc" });
  const minStartMs = nowDt.plus({ hours: 2 }).toMillis();

  const startDay = DateTime.fromJSDate(params.fromDate, { zone: "utc" })
    .setZone(tz)
    .startOf("day");
  const endDay = DateTime.fromJSDate(params.toDate, { zone: "utc" })
    .setZone(tz)
    .endOf("day");

  const slots: ComputedSlot[] = [];
  let cursorDay = startDay;

  while (cursorDay <= endDay) {
    const dow = luxonWeekdayToZeroSun(cursorDay.weekday);
    const dayRules = params.rules.filter((r) => r.dayOfWeek === dow);

    for (const rule of dayRules) {
      const [sh, sm] = rule.startTime.split(":").map(Number);
      const [eh, em] = rule.endTime.split(":").map(Number);
      if (
        Number.isNaN(sh) ||
        Number.isNaN(sm) ||
        Number.isNaN(eh) ||
        Number.isNaN(em)
      ) {
        continue;
      }

      const ruleStart = cursorDay.set({
        hour: sh,
        minute: sm,
        second: 0,
        millisecond: 0,
      });
      const ruleEnd = cursorDay.set({
        hour: eh,
        minute: em,
        second: 0,
        millisecond: 0,
      });

      const slotMins = Math.max(15, rule.slotMinutes || 120);
      const maxJobs = Math.max(1, rule.maxParallelJobs || 1);

      let slotStart = ruleStart;
      while (slotStart.plus({ minutes: slotMins }) <= ruleEnd) {
        const slotEnd = slotStart.plus({ minutes: slotMins });
        const slotStartMs = slotStart.toMillis();
        const slotEndMs = slotEnd.toMillis();

        // Must be at least 2 hours from now
        if (slotStartMs >= minStartMs) {
          const isBlocked = params.blockedTimes.some((bt) =>
            rangesOverlap(
              slotStartMs,
              slotEndMs,
              bt.startAt.getTime(),
              bt.endAt.getTime()
            )
          );

          if (!isBlocked) {
            const overlappingBookings = params.existingBookings.filter((b) =>
              rangesOverlap(
                slotStartMs,
                slotEndMs,
                b.startAt.getTime(),
                b.endAt.getTime()
              )
            ).length;

            if (overlappingBookings < maxJobs) {
              slots.push({
                startUtc: slotStart.toUTC().toISO()!,
                endUtc: slotEnd.toUTC().toISO()!,
                label: `${slotStart.toFormat("EEE, MMM d")} · ${slotStart.toFormat(
                  "h:mm a"
                )} – ${slotEnd.toFormat("h:mm a")} ${slotStart.toFormat("ZZZZ")}`,
              });
            }
          }
        }

        slotStart = slotStart.plus({ minutes: slotMins });
      }
    }

    cursorDay = cursorDay.plus({ days: 1 });
  }

  return slots;
}

export async function getAvailableSlots(
  businessId: string,
  fromDate: Date,
  toDate: Date
): Promise<ComputedSlot[]> {
  const [business] = await db
    .select({ timezone: schema.businesses.timezone })
    .from(schema.businesses)
    .where(eq(schema.businesses.id, businessId))
    .limit(1);

  if (!business) return [];

  const [rules, blocked, activeBookings] = await Promise.all([
    db
      .select()
      .from(schema.availabilityRules)
      .where(eq(schema.availabilityRules.businessId, businessId)),
    db
      .select()
      .from(schema.blockedTimes)
      .where(
        and(
          eq(schema.blockedTimes.businessId, businessId),
          lte(schema.blockedTimes.startAt, toDate),
          gte(schema.blockedTimes.endAt, fromDate)
        )
      ),
    db
      .select({
        startAt: schema.bookings.startAt,
        endAt: schema.bookings.endAt,
      })
      .from(schema.bookings)
      .where(
        and(
          eq(schema.bookings.businessId, businessId),
          ne(schema.bookings.status, "cancelled"),
          lte(schema.bookings.startAt, toDate),
          gte(schema.bookings.endAt, fromDate)
        )
      ),
  ]);

  return computeAvailableSlots({
    timezone: business.timezone,
    rules: rules.map((r) => ({
      dayOfWeek: r.dayOfWeek,
      startTime: r.startTime,
      endTime: r.endTime,
      slotMinutes: r.slotMinutes,
      maxParallelJobs: r.maxParallelJobs,
    })),
    blockedTimes: blocked.map((b) => ({
      startAt: b.startAt,
      endAt: b.endAt,
    })),
    existingBookings: activeBookings,
    fromDate,
    toDate,
  });
}
