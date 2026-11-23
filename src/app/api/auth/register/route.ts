import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { errorJson, handleApiError, sanitizeText } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { generateUniqueSlug } from "@/lib/slug";
import { geocodeAddress } from "@/lib/geo";

const registerSchema = z.object({
  businessName: z
    .string()
    .min(2, "Business name must be at least 2 characters")
    .max(80),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  logoUrl: z.string().url("Please enter a valid logo URL").optional().or(z.literal("")),
  phone: z.string().min(7, "Please enter a valid contact number").optional().or(z.literal("")),
  city: z.string().min(2, "Please enter a city name").optional().or(z.literal("")),
  zip: z.string().regex(/^\d{5}$/, "Please enter a valid 5-digit ZIP code").optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    checkRateLimit(
      `register:${ip}`,
      10,
      60 * 60 * 1000,
      "Too many registration attempts. Please try again later."
    );

    const body = await req.json();
    const parsed = registerSchema.parse(body);

    const normalizedEmail = parsed.email.toLowerCase().trim();
    const cleanBizName = sanitizeText(parsed.businessName);
    const cleanPhone = parsed.phone ? sanitizeText(parsed.phone) : "";
    const cleanCity = parsed.city ? sanitizeText(parsed.city) : "";
    const cleanZip = parsed.zip ? parsed.zip.trim() : "";
    const cleanLogoUrl = parsed.logoUrl ? parsed.logoUrl.trim() : null;

    const existing = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      return errorJson(
        "An account with this email already exists.",
        "EMAIL_EXISTS",
        409
      );
    }

    let lat = 30.2672;
    let lng = -97.7431;
    if (cleanCity || cleanZip) {
      const geo = await geocodeAddress(
        [cleanCity, cleanZip].filter(Boolean).join(", ")
      );
      if (geo) {
        lat = geo.lat;
        lng = geo.lng;
      }
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const slug = await generateUniqueSlug(cleanBizName);

    const created = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(schema.users)
        .values({
          email: normalizedEmail,
          passwordHash,
          name: cleanBizName,
          authProvider: "credentials",
          role: "owner",
        })
        .returning({ id: schema.users.id });

      const [biz] = await tx
        .insert(schema.businesses)
        .values({
          ownerId: user.id,
          name: cleanBizName,
          slug,
          logoUrl: cleanLogoUrl,
          phone: cleanPhone,
          email: normalizedEmail,
          city: cleanCity,
          zip: cleanZip,
          lat,
          lng,
          status: "approved",
          onboardingCompleted: true,
          subscriptionStatus: "trial",
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          services: ["AC Repair", "Heating"],
        })
        .returning({ id: schema.businesses.id });

      if (cleanZip) {
        await tx.insert(schema.serviceAreas).values({
          businessId: biz.id,
          zipCode: cleanZip,
        });
      }

      // Default Mon-Fri availability rules
      await tx.insert(schema.availabilityRules).values(
        [1, 2, 3, 4, 5].map((dow) => ({
          businessId: biz.id,
          dayOfWeek: dow,
          startTime: "08:00",
          endTime: "17:00",
          slotMinutes: 120,
          maxParallelJobs: 1,
        }))
      );

      return { userId: user.id, businessId: biz.id };
    });

    return NextResponse.json(
      { ok: true, userId: created.userId, businessId: created.businessId },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
