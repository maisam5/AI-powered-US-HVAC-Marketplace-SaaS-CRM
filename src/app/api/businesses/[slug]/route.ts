import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { errorJson, handleApiError } from "@/lib/errors";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;

    const [biz] = await db
      .select()
      .from(schema.businesses)
      .where(eq(schema.businesses.slug, slug))
      .limit(1);

    if (!biz) {
      return errorJson("Business not found", "NOT_FOUND", 404);
    }

    const [rules, areas, reviewRows] = await Promise.all([
      db
        .select()
        .from(schema.availabilityRules)
        .where(eq(schema.availabilityRules.businessId, biz.id)),
      db
        .select({ zipCode: schema.serviceAreas.zipCode })
        .from(schema.serviceAreas)
        .where(eq(schema.serviceAreas.businessId, biz.id)),
      db
        .select()
        .from(schema.reviews)
        .where(eq(schema.reviews.businessId, biz.id))
        .orderBy(desc(schema.reviews.createdAt)),
    ]);

    const ruleMap = new Map(rules.map((r) => [r.dayOfWeek, r]));
    const hours = Array.from({ length: 7 }, (_, dow) => {
      const rule = ruleMap.get(dow);
      return {
        day_of_week: dow,
        is_open: Boolean(rule),
        start_time: rule?.startTime ?? "08:00",
        end_time: rule?.endTime ?? "17:00",
      };
    });

    return NextResponse.json({
      id: biz.id,
      slug: biz.slug,
      name: biz.name,
      description: biz.description,
      logo_url: biz.logoUrl,
      phone: biz.phone,
      email: biz.email,
      address: biz.address,
      city: biz.city,
      state: biz.state,
      zip: biz.zip,
      lat: biz.lat,
      lng: biz.lng,
      distance_miles: null,
      services: biz.services,
      is_24x7: biz.is24x7,
      timezone: biz.timezone,
      radius_miles: biz.serviceRadiusMiles,
      rating_avg: biz.ratingAvg,
      review_count: reviewRows.length,
      hours,
      service_zips: areas.map((a) => a.zipCode),
      reviews: reviewRows.map((r) => ({
        id: r.id,
        author_name: r.authorName,
        rating: r.rating,
        comment: r.comment,
        created_at: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
