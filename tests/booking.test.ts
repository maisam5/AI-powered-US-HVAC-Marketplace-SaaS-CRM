import { describe, expect, it, vi, beforeEach } from "vitest";

const state = {
  existingBookingsCount: 0,
  blockedCount: 0,
};

vi.mock("@/lib/email", () => ({
  sendBookingConfirmationCustomerEmail: vi.fn().mockResolvedValue(undefined),
  sendNewBookingOwnerEmail: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/db", () => {
  const schema = {
    availabilityRules: { businessId: "business_id" },
    blockedTimes: { businessId: "business_id", startAt: "start_at", endAt: "end_at" },
    bookings: { businessId: "business_id", status: "status", startAt: "start_at", endAt: "end_at", id: "id" },
    customers: { id: "id", businessId: "business_id", email: "email" },
    leads: { id: "id" },
    conversations: { id: "id" },
  };

  let selectCall = 0;

  const db = {
    transaction: async (cb: (tx: unknown) => Promise<unknown>) => {
      selectCall = 0;
      const tx = {
        execute: async () => ({
          rows: [
            {
              id: "biz-1",
              name: "Test HVAC",
              phone: "512-555-0100",
              email: "owner@testhvac.com",
              address: "100 Main St",
              city: "Austin",
              state: "TX",
              zip: "78701",
              timezone: "America/Chicago",
            },
          ],
        }),
        select: () => ({
          from: () => ({
            where: () => {
              selectCall += 1;
              if (selectCall === 1) {
                // availabilityRules
                return Promise.resolve([
                  { dayOfWeek: 2, slotMinutes: 120, maxParallelJobs: 1 },
                ]);
              }
              if (selectCall === 2) {
                // blockedTimes
                return {
                  limit: async () =>
                    state.blockedCount > 0 ? [{ id: "blk-1" }] : [],
                };
              }
              if (selectCall === 3) {
                // existing bookings
                return Promise.resolve(
                  Array.from({ length: state.existingBookingsCount }, (_, i) => ({
                    id: `bk-${i}`,
                  }))
                );
              }
              // customer lookup
              return { limit: async () => [] };
            },
          }),
        }),
        insert: () => ({
          values: () => ({
            returning: async () => [
              {
                id: "created-id",
                startAt: new Date("2026-12-01T16:00:00.000Z"),
                endAt: new Date("2026-12-01T18:00:00.000Z"),
              },
            ],
          }),
        }),
        update: () => ({
          set: () => ({ where: async () => undefined }),
        }),
      };
      return cb(tx);
    },
  };

  return { db, schema };
});

import { createBooking } from "@/lib/booking";

describe("createBooking double-booking prevention", () => {
  beforeEach(() => {
    state.existingBookingsCount = 0;
    state.blockedCount = 0;
  });

  it("creates a booking when slot capacity is available", async () => {
    const res = await createBooking({
      businessId: "biz-1",
      customerName: "Jane Doe",
      customerEmail: "jane@example.com",
      serviceType: "AC Repair",
      slotStartIso: "2026-12-01T16:00:00.000Z",
    });

    expect(res.id).toBe("created-id");
    expect(res.token).toHaveLength(48);
  });

  it("rejects with 409 SLOT_UNAVAILABLE when slot already has max parallel bookings", async () => {
    state.existingBookingsCount = 1;

    await expect(
      createBooking({
        businessId: "biz-1",
        customerName: "Second Customer",
        customerEmail: "second@example.com",
        serviceType: "AC Repair",
        slotStartIso: "2026-12-01T16:00:00.000Z",
      })
    ).rejects.toMatchObject({
      status: 409,
      code: "SLOT_UNAVAILABLE",
    });
  });

  it("rejects with 409 SLOT_BLOCKED when slot overlaps a blocked time", async () => {
    state.blockedCount = 1;

    await expect(
      createBooking({
        businessId: "biz-1",
        customerName: "Blocked Customer",
        serviceType: "AC Repair",
        slotStartIso: "2026-12-01T16:00:00.000Z",
      })
    ).rejects.toMatchObject({
      status: 409,
      code: "SLOT_BLOCKED",
    });
  });
});
