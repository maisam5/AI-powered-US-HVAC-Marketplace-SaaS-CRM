import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth-helpers";
import { errorJson, handleApiError } from "@/lib/errors";

const patchUserRoleSchema = z.object({
  role: z.enum(["owner", "admin"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchUserRoleSchema.parse(body);

    if (id === session.user.id && parsed.role !== "admin") {
      return errorJson(
        "You cannot remove your own admin role.",
        "SELF_DEMOTE_FORBIDDEN",
        400
      );
    }

    const [updated] = await db
      .update(schema.users)
      .set({ role: parsed.role })
      .where(eq(schema.users.id, id))
      .returning();

    if (!updated) {
      return errorJson("User not found", "NOT_FOUND", 404);
    }

    return NextResponse.json({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      auth_provider: updated.authProvider,
      created_at: updated.createdAt.toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
