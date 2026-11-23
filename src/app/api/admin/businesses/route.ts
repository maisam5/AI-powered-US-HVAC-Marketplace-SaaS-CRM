import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth-helpers";
import { handleApiError } from "@/lib/errors";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const status = req.nextUrl.searchParams.get("status") || "all";
    const q = req.nextUrl.searchParams.get("q")?.trim();

    const allRows = await db
      .select({
        id: schema.businesses.id,
        status: schema.businesses.status,
      })
      .from(schema.businesses);

    const counts = {
      all: allRows.length,
      approved: allRows.filter((b) => b.status === "approved").length,
      pending: allRows.filter((b) => b.status === "pending").length,
      suspended: allRows.filter((b) => b.status === "suspended").length,
      rejected: allRows.filter((b) => b.status === "rejected").length,
    };

    const conditions = [];
    if (status && status !== "all") {
      conditions.push(eq(schema.businesses.status, status));
    }
    if (q) {
      conditions.push(
        or(
          ilike(schema.businesses.name, `%${q}%`),
          ilike(schema.businesses.city, `%${q}%`),
          ilike(schema.businesses.email, `%${q}%`),
          ilike(schema.businesses.zip, `%${q}%`)
        )!
      );
    }

    const rows = await db
      .select()
      .from(schema.businesses)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(schema.businesses.createdAt));

    return NextResponse.json({
      items: rows.map((b) => ({
        id: b.id,
        slug: b.slug,
        name: b.name,
        email: b.email,
        phone: b.phone,
        city: b.city,
        state: b.state,
        zip: b.zip,
        services: b.services,
        status: b.status,
        created_at: b.createdAt.toISOString(),
      })),
      counts,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
