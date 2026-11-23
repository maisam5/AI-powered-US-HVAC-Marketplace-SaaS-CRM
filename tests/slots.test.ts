import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import { computeAvailableSlots } from "@/lib/slots";

describe("computeAvailableSlots", () => {
  it("generates slots in business timezone and excludes < 2h lead time", () => {
    // 2026-12-01 is a Tuesday (dayOfWeek = 2)
    // 07:30 AM Chicago = 13:30 UTC
    const now = DateTime.fromISO("2026-12-01T07:30:00", {
      zone: "America/Chicago",
    }).toJSDate();

    const fromDate = DateTime.fromISO("2026-12-01T00:00:00", {
      zone: "America/Chicago",
    }).toJSDate();
    const toDate = DateTime.fromISO("2026-12-01T23:59:59", {
      zone: "America/Chicago",
    }).toJSDate();

    const slots = computeAvailableSlots({
      timezone: "America/Chicago",
      rules: [
        {
          dayOfWeek: 2,
          startTime: "08:00",
          endTime: "16:00",
          slotMinutes: 120,
          maxParallelJobs: 1,
        },
      ],
      blockedTimes: [],
      existingBookings: [],
      fromDate,
      toDate,
      now,
    });

    // 08:00 is < 2h from 07:30 (min 09:30), so 08:00-10:00 is excluded.
    // Remaining slots: 10:00-12:00, 12:00-14:00, 14:00-16:00
    expect(slots).toHaveLength(3);
    expect(slots[0].label).toContain("10:00 AM");
    expect(slots[2].label).toContain("2:00 PM");
  });

  it("subtracts blocked times and respects maxParallelJobs", () => {
    const now = DateTime.fromISO("2026-12-01T00:00:00", {
      zone: "America/Chicago",
    }).toJSDate();
    const fromDate = now;
    const toDate = DateTime.fromISO("2026-12-01T23:59:59", {
      zone: "America/Chicago",
    }).toJSDate();

    const blockStart = DateTime.fromISO("2026-12-01T12:00:00", {
      zone: "America/Chicago",
    }).toJSDate();
    const blockEnd = DateTime.fromISO("2026-12-01T13:00:00", {
      zone: "America/Chicago",
    }).toJSDate();

    const bookingStart = DateTime.fromISO("2026-12-01T10:00:00", {
      zone: "America/Chicago",
    }).toJSDate();
    const bookingEnd = DateTime.fromISO("2026-12-01T12:00:00", {
      zone: "America/Chicago",
    }).toJSDate();

    // With maxParallelJobs = 2 and 1 booking at 10:00, 10:00 is still open; 12:00 is blocked
    const slotsCap2 = computeAvailableSlots({
      timezone: "America/Chicago",
      rules: [
        {
          dayOfWeek: 2,
          startTime: "08:00",
          endTime: "16:00",
          slotMinutes: 120,
          maxParallelJobs: 2,
        },
      ],
      blockedTimes: [{ startAt: blockStart, endAt: blockEnd }],
      existingBookings: [{ startAt: bookingStart, endAt: bookingEnd }],
      fromDate,
      toDate,
      now,
    });

    expect(slotsCap2).toHaveLength(3); // 08:00, 10:00, 14:00 (12:00 blocked)
    expect(slotsCap2.some((s) => s.label.includes("10:00 AM –"))).toBe(true);
    expect(slotsCap2.some((s) => s.label.includes("12:00 PM –"))).toBe(false);

    // With maxParallelJobs = 1, 10:00 is now full too
    const slotsCap1 = computeAvailableSlots({
      timezone: "America/Chicago",
      rules: [
        {
          dayOfWeek: 2,
          startTime: "08:00",
          endTime: "16:00",
          slotMinutes: 120,
          maxParallelJobs: 1,
        },
      ],
      blockedTimes: [{ startAt: blockStart, endAt: blockEnd }],
      existingBookings: [{ startAt: bookingStart, endAt: bookingEnd }],
      fromDate,
      toDate,
      now,
    });

    expect(slotsCap1).toHaveLength(2); // 08:00, 14:00
    expect(slotsCap1.some((s) => s.label.includes("10:00 AM –"))).toBe(false);
  });
});
