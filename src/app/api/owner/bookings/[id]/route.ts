import { NextRequest, NextResponse } from "next/server";
import { DateTime } from "luxon";
import { and, eq, gt, lt, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { errorJson, handleApiError } from "@/lib/errors";

const patchBookingSchema = z.object({
  start_at: z.string().optional(),
  end_at: z.string().optional(),
  status: z
    .enum(["confirmed", "rescheduled", "completed", "cancelled"])
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { business } = await requireOwner();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchBookingSchema.parse(body);

    const [existing] = await db
      .select()
      .from(schema.bookings)
      .where(
        and(
          eq(schema.bookings.id, id),
          eq(schema.bookings.businessId, business.id)
        )
      )
      .limit(1);

    if (!existing) {
      return errorJson("Booking not found", "NOT_FOUND", 404);
    }

    const nextStart = parsed.start_at
      ? new Date(parsed.start_at)
      : existing.startAt;
    const nextEnd = parsed.end_at ? new Date(parsed.end_at) : existing.endAt;

    if (parsed.start_at || parsed.end_at) {
      if (
        Number.isNaN(nextStart.getTime()) ||
        Number.isNaN(nextEnd.getTime()) ||
        nextEnd <= nextStart
      ) {
        return errorJson("Invalid reschedule range", "INVALID_RANGE", 400);
      }

      // Check capacity & blocked times for the new time
      const rules = await db
        .select()
        .from(schema.availabilityRules)
        .where(eq(schema.availabilityRules.businessId, business.id));

      const dtInTz = DateTime.fromJSDate(nextStart, { zone: "utc" }).setZone(
        business.timezone
      );
      const dow = dtInTz.weekday === 7 ? 0 : dtInTz.weekday;
      const rule = rules.find((r) => r.dayOfWeek === dow);
      const maxJobs = Math.max(1, rule?.maxParallelJobs ?? 1);

      const [blocks, conflicts] = await Promise.all([
        db
          .select({ id: schema.blockedTimes.id })
          .from(schema.blockedTimes)
          .where(
            and(
              eq(schema.blockedTimes.businessId, business.id),
              lt(schema.blockedTimes.startAt, nextEnd),
              gt(schema.blockedTimes.endAt, nextStart)
            )
          )
          .limit(1),
        db
          .select({ id: schema.bookings.id })
          .from(schema.bookings)
          .where(
            and(
              eq(schema.bookings.businessId, business.id),
              ne(schema.bookings.id, existing.id),
              ne(schema.bookings.status, "cancelled"),
              lt(schema.bookings.startAt, nextEnd),
              gt(schema.bookings.endAt, nextStart)
            )
          ),
      ]);

      if (blocks.length > 0) {
        return errorJson(
          "New time conflicts with a blocked time.",
          "SLOT_BLOCKED",
          409
        );
      }

      if (conflicts.length >= maxJobs) {
        return errorJson(
          "New time conflicts with existing bookings.",
          "SLOT_UNAVAILABLE",
          409
        );
      }
    }

    const [updated] = await db
      .update(schema.bookings)
      .set({
        startAt: nextStart,
        endAt: nextEnd,
        status: parsed.status ?? existing.status,
      })
      .where(eq(schema.bookings.id, existing.id))
      .returning();

    if (parsed.status === "cancelled" && existing.leadId) {
      await db
        .update(schema.leads)
        .set({ stage: "cancelled" })
        .where(eq(schema.leads.id, existing.leadId));
    } else if (parsed.status === "completed" && existing.leadId) {
      await db
        .update(schema.leads)
        .set({ stage: "completed" })
        .where(eq(schema.leads.id, existing.leadId));
    }

    return NextResponse.json({
      id: updated.id,
      business_id: business.id,
      business_name: business.name,
      business_slug: business.slug,
      business_timezone: business.timezone,
      customer_name: "Customer",
      service_type: "HVAC Service",
      start_at: updated.startAt.toISOString(),
      end_at: updated.endAt.toISOString(),
      status: updated.status,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
