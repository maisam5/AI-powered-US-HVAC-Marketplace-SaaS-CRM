import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { errorJson, handleApiError } from "@/lib/errors";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { business } = await requireOwner();
    const { id } = await context.params;

    const deleted = await db
      .delete(schema.blockedTimes)
      .where(
        and(
          eq(schema.blockedTimes.id, id),
          eq(schema.blockedTimes.businessId, business.id)
        )
      )
      .returning({ id: schema.blockedTimes.id });

    if (deleted.length === 0) {
      return errorJson("Blocked time not found", "NOT_FOUND", 404);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
