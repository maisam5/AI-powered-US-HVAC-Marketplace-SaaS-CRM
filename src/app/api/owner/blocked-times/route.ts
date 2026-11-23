import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { errorJson, handleApiError, sanitizeText } from "@/lib/errors";

const createBlockedSchema = z.object({
  start_at: z.string().min(10),
  end_at: z.string().min(10),
  reason: z.string().max(200).optional(),
});

export async function GET() {
  try {
    const { business } = await requireOwner();
    const rows = await db
      .select()
      .from(schema.blockedTimes)
      .where(eq(schema.blockedTimes.businessId, business.id))
      .orderBy(asc(schema.blockedTimes.startAt));

    return NextResponse.json({
      items: rows.map((r) => ({
        id: r.id,
        start_at: r.startAt.toISOString(),
        end_at: r.endAt.toISOString(),
        reason: r.reason,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { business } = await requireOwner();
    const body = await req.json();
    const parsed = createBlockedSchema.parse(body);

    const startAt = new Date(parsed.start_at);
    const endAt = new Date(parsed.end_at);

    if (
      Number.isNaN(startAt.getTime()) ||
      Number.isNaN(endAt.getTime()) ||
      endAt <= startAt
    ) {
      return errorJson(
        "End time must be after start time.",
        "INVALID_RANGE",
        400
      );
    }

    const [created] = await db
      .insert(schema.blockedTimes)
      .values({
        businessId: business.id,
        startAt,
        endAt,
        reason: parsed.reason ? sanitizeText(parsed.reason) : null,
      })
      .returning();

    return NextResponse.json(
      {
        id: created.id,
        start_at: created.startAt.toISOString(),
        end_at: created.endAt.toISOString(),
        reason: created.reason,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
