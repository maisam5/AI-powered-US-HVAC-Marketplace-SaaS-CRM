import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth-helpers";
import { errorJson, handleApiError } from "@/lib/errors";

const patchAdminBusinessSchema = z.object({
  status: z.enum(["approved", "suspended", "rejected", "pending"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchAdminBusinessSchema.parse(body);

    const [updated] = await db
      .update(schema.businesses)
      .set({ status: parsed.status })
      .where(eq(schema.businesses.id, id))
      .returning();

    if (!updated) {
      return errorJson("Business not found", "NOT_FOUND", 404);
    }

    return NextResponse.json({
      id: updated.id,
      slug: updated.slug,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      city: updated.city,
      state: updated.state,
      zip: updated.zip,
      services: updated.services,
      status: updated.status,
      created_at: updated.createdAt.toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
