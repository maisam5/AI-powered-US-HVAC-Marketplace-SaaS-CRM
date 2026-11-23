import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { handleApiError, sanitizeText } from "@/lib/errors";
import { geocodeAddress } from "@/lib/geo";

const updateBusinessSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(1000).optional(),
  logo_url: z.string().url().optional().or(z.literal("")),
  phone: z.string().min(7),
  email: z.string().email(),
  address: z.string().min(3),
  city: z.string().min(2),
  state: z.string().length(2),
  zip: z.string().regex(/^\d{5}$/),
  timezone: z.string().min(2).optional(),
  services: z.array(z.string()).min(1),
  service_zips: z.array(z.string().regex(/^\d{5}$/)).default([]),
  is_24x7: z.boolean(),
  radius_miles: z.number().min(1).max(250),
});

async function formatOwnerBusiness(biz: typeof schema.businesses.$inferSelect) {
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
    const r = ruleMap.get(dow);
    return {
      day_of_week: dow,
      is_open: Boolean(r),
      start_time: r?.startTime ?? "08:00",
      end_time: r?.endTime ?? "17:00",
    };
  });

  return {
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
    services: biz.services,
    is_24x7: biz.is24x7,
    timezone: biz.timezone,
    radius_miles: biz.serviceRadiusMiles,
    rating_avg: biz.ratingAvg,
    review_count: reviewRows.length,
    status: biz.status,
    hours,
    service_zips: areas.map((a) => a.zipCode),
    reviews: reviewRows.map((r) => ({
      id: r.id,
      author_name: r.authorName,
      rating: r.rating,
      comment: r.comment,
      created_at: r.createdAt.toISOString(),
    })),
  };
}

export async function GET() {
  try {
    const { business } = await requireOwner();
    return NextResponse.json(await formatOwnerBusiness(business));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { business } = await requireOwner();
    const body = await req.json();
    const parsed = updateBusinessSchema.parse(body);

    const addressChanged =
      parsed.address !== business.address ||
      parsed.city !== business.city ||
      parsed.state.toUpperCase() !== business.state ||
      parsed.zip !== business.zip;

    let lat = business.lat;
    let lng = business.lng;
    if (addressChanged) {
      const geo = await geocodeAddress(
        `${parsed.address}, ${parsed.city}, ${parsed.state} ${parsed.zip}`
      );
      if (geo) {
        lat = geo.lat;
        lng = geo.lng;
      }
    }

    const updated = await db.transaction(async (tx) => {
      const [biz] = await tx
        .update(schema.businesses)
        .set({
          name: sanitizeText(parsed.name),
          description: parsed.description
            ? sanitizeText(parsed.description)
            : null,
          logoUrl: parsed.logo_url || null,
          phone: sanitizeText(parsed.phone),
          email: parsed.email.toLowerCase().trim(),
          address: sanitizeText(parsed.address),
          city: sanitizeText(parsed.city),
          state: parsed.state.toUpperCase(),
          zip: parsed.zip,
          lat,
          lng,
          timezone: parsed.timezone || business.timezone,
          services: parsed.services,
          is24x7: parsed.is_24x7,
          serviceRadiusMiles: parsed.radius_miles,
        })
        .where(eq(schema.businesses.id, business.id))
        .returning();

      await tx
        .delete(schema.serviceAreas)
        .where(eq(schema.serviceAreas.businessId, business.id));

      const uniqueZips = Array.from(new Set(parsed.service_zips));
      if (uniqueZips.length > 0) {
        await tx.insert(schema.serviceAreas).values(
          uniqueZips.map((zipCode) => ({
            businessId: business.id,
            zipCode,
          }))
        );
      }

      return biz;
    });

    return NextResponse.json(await formatOwnerBusiness(updated));
  } catch (err) {
    return handleApiError(err);
  }
}
