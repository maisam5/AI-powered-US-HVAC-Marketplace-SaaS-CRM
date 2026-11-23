import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { handleApiError } from "@/lib/errors";

const availabilitySchema = z.object({
  timezone: z.string().min(2),
  slot_duration_minutes: z.number().min(15).max(480),
  max_parallel_jobs: z.number().min(1).max(20),
  hours: z
    .array(
      z.object({
        day_of_week: z.number().int().min(0).max(6),
        is_open: z.boolean(),
        start_time: z.string().regex(/^\d{2}:\d{2}$/),
        end_time: z.string().regex(/^\d{2}:\d{2}$/),
      })
    )
    .length(7),
});

export async function GET() {
  try {
    const { business } = await requireOwner();
    const rules = await db
      .select()
      .from(schema.availabilityRules)
      .where(eq(schema.availabilityRules.businessId, business.id));

    const ruleMap = new Map(rules.map((r) => [r.dayOfWeek, r]));
    const firstRule = rules[0];

    const hours = Array.from({ length: 7 }, (_, dow) => {
      const r = ruleMap.get(dow);
      return {
        day_of_week: dow,
        is_open: Boolean(r),
        start_time: r?.startTime ?? "08:00",
        end_time: r?.endTime ?? "17:00",
      };
    });

    return NextResponse.json({
      timezone: business.timezone,
      slot_duration_minutes: firstRule?.slotMinutes ?? 120,
      max_parallel_jobs: firstRule?.maxParallelJobs ?? 1,
      hours,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { business } = await requireOwner();
    const body = await req.json();
    const parsed = availabilitySchema.parse(body);

    await db.transaction(async (tx) => {
      await tx
        .update(schema.businesses)
        .set({ timezone: parsed.timezone })
        .where(eq(schema.businesses.id, business.id));

      await tx
        .delete(schema.availabilityRules)
        .where(eq(schema.availabilityRules.businessId, business.id));

      const openDays = parsed.hours.filter((h) => h.is_open);
      if (openDays.length > 0) {
        await tx.insert(schema.availabilityRules).values(
          openDays.map((h) => ({
            businessId: business.id,
            dayOfWeek: h.day_of_week,
            startTime: h.start_time,
            endTime: h.end_time,
            slotMinutes: parsed.slot_duration_minutes,
            maxParallelJobs: parsed.max_parallel_jobs,
          }))
        );
      }
    });

    return NextResponse.json(parsed);
  } catch (err) {
    return handleApiError(err);
  }
}
