import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { auth } from "@/auth";
import { errorJson, handleApiError, sanitizeText } from "@/lib/errors";
import { geocodeAddress } from "@/lib/geo";
import { generateUniqueSlug } from "@/lib/slug";

const onboardingSchema = z.object({
  businessName: z.string().min(2).max(80),
  phone: z.string().min(7),
  address: z.string().min(3),
  city: z.string().min(2),
  state: z.string().length(2),
  zip: z.string().regex(/^\d{5}$/),
  services: z.array(z.string()).min(1),
  is_24x7: z.boolean().default(false),
});

async function handleOnboarding(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return errorJson("Authentication required", "UNAUTHORIZED", 401);
    }

    const body = await req.json();
    const parsed = onboardingSchema.parse(body);

    const [existingBiz] = await db
      .select()
      .from(schema.businesses)
      .where(eq(schema.businesses.ownerId, session.user.id))
      .limit(1);

    if (!existingBiz) {
      return errorJson("Business record not found", "NOT_FOUND", 404);
    }

    const cleanName = sanitizeText(parsed.businessName);
    const fullAddress = `${parsed.address}, ${parsed.city}, ${parsed.state} ${parsed.zip}`;
    const geo = await geocodeAddress(fullAddress);

    const slug =
      existingBiz.slug || (await generateUniqueSlug(cleanName));

    await db
      .update(schema.businesses)
      .set({
        name: cleanName,
        slug,
        phone: sanitizeText(parsed.phone),
        address: sanitizeText(parsed.address),
        city: sanitizeText(parsed.city),
        state: parsed.state.toUpperCase(),
        zip: parsed.zip,
        lat: geo?.lat ?? existingBiz.lat,
        lng: geo?.lng ?? existingBiz.lng,
        services: parsed.services,
        is24x7: parsed.is_24x7,
        status: "approved",
        onboardingCompleted: true,
      })
      .where(eq(schema.businesses.id, existingBiz.id));

    const existingRules = await db
      .select({ id: schema.availabilityRules.id })
      .from(schema.availabilityRules)
      .where(eq(schema.availabilityRules.businessId, existingBiz.id))
      .limit(1);

    if (existingRules.length === 0) {
      await db.insert(schema.availabilityRules).values(
        [1, 2, 3, 4, 5].map((dow) => ({
          businessId: existingBiz.id,
          dayOfWeek: dow,
          startTime: "08:00",
          endTime: "17:00",
          slotMinutes: 120,
          maxParallelJobs: 1,
        }))
      );
    }

    return NextResponse.json({
      ok: true,
      businessId: existingBiz.id,
      onboardingCompleted: true,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  return handleOnboarding(req);
}

export async function POST(req: NextRequest) {
  return handleOnboarding(req);
}
