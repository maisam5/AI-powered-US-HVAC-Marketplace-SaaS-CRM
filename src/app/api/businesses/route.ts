import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { handleApiError } from "@/lib/errors";
import { geocodeAddress, haversineMiles } from "@/lib/geo";

const PAGE_SIZE = 20;

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const rawZip = sp.get("zip")?.trim() || undefined;
    const rawCity = sp.get("city")?.trim() || undefined;
    const rawQ = sp.get("q")?.trim() || undefined;
    const service = sp.get("service")?.trim() || undefined;
    const emergency = sp.get("emergency") === "true";
    const radius = Math.min(250, Math.max(1, Number(sp.get("radius") || 25)));
    const page = Math.max(1, Number(sp.get("page") || 1));

    // If q is a 5-digit ZIP, treat it as zip
    const zip = rawZip || (rawQ && /^\d{5}$/.test(rawQ) ? rawQ : undefined);
    const textQuery = rawCity || (!zip ? rawQ : undefined);

    let targetLat = sp.get("lat") ? Number(sp.get("lat")) : null;
    let targetLng = sp.get("lng") ? Number(sp.get("lng")) : null;

    if (
      (targetLat === null ||
        targetLng === null ||
        Number.isNaN(targetLat) ||
        Number.isNaN(targetLng)) &&
      (zip || textQuery)
    ) {
      const geo = await geocodeAddress(zip || textQuery || "");
      if (geo) {
        targetLat = geo.lat;
        targetLng = geo.lng;
      } else {
        targetLat = null;
        targetLng = null;
      }
    }

    const conditions = [
      eq(schema.businesses.status, "approved"),
      eq(schema.businesses.onboardingCompleted, true),
    ];

    if (emergency) {
      conditions.push(eq(schema.businesses.is24x7, true));
    }

    if (service) {
      conditions.push(sql`${service} = ANY(${schema.businesses.services})`);
    }

    // Find business IDs that explicitly serve the searched ZIP
    let zipMatchedBizIds: Set<string> | null = null;
    if (zip) {
      const areaRows = await db
        .select({ businessId: schema.serviceAreas.businessId })
        .from(schema.serviceAreas)
        .where(eq(schema.serviceAreas.zipCode, zip));
      zipMatchedBizIds = new Set(areaRows.map((a) => a.businessId));

      // If geocoding failed, filter directly in SQL by ZIP or service area
      if (targetLat === null || targetLng === null) {
        const idList = Array.from(zipMatchedBizIds);
        if (idList.length > 0) {
          conditions.push(
            or(
              eq(schema.businesses.zip, zip),
              inArray(schema.businesses.id, idList)
            )!
          );
        } else {
          conditions.push(eq(schema.businesses.zip, zip));
        }
      }
    }

    if (textQuery && (targetLat === null || targetLng === null)) {
      const primaryToken = textQuery.split(",")[0].trim();
      conditions.push(
        or(
          ilike(schema.businesses.name, `%${primaryToken}%`),
          ilike(schema.businesses.city, `%${primaryToken}%`),
          ilike(schema.businesses.state, `%${primaryToken}%`),
          ilike(schema.businesses.zip, `%${primaryToken}%`)
        )!
      );
    }

    const rows = await db
      .select({
        id: schema.businesses.id,
        slug: schema.businesses.slug,
        name: schema.businesses.name,
        logoUrl: schema.businesses.logoUrl,
        city: schema.businesses.city,
        state: schema.businesses.state,
        zip: schema.businesses.zip,
        lat: schema.businesses.lat,
        lng: schema.businesses.lng,
        services: schema.businesses.services,
        is24x7: schema.businesses.is24x7,
        ratingAvg: schema.businesses.ratingAvg,
      })
      .from(schema.businesses)
      .where(and(...conditions))
      .orderBy(desc(schema.businesses.ratingAvg));

    const reviewCounts = await db
      .select({
        businessId: schema.reviews.businessId,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.reviews)
      .groupBy(schema.reviews.businessId);

    const countMap = new Map(reviewCounts.map((r) => [r.businessId, r.count]));

    const textToken = textQuery
      ? textQuery.split(",")[0].trim().toLowerCase()
      : "";

    let items = rows.map((row) => {
      const distance =
        targetLat !== null && targetLng !== null
          ? haversineMiles(targetLat, targetLng, row.lat, row.lng)
          : null;

      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        logo_url: row.logoUrl,
        city: row.city,
        state: row.state,
        zip: row.zip,
        lat: row.lat,
        lng: row.lng,
        distance_miles: distance,
        services: row.services,
        is_24x7: row.is24x7,
        rating_avg: row.ratingAvg,
        review_count: countMap.get(row.id) ?? 0,
      };
    });

    if (targetLat !== null && targetLng !== null) {
      items = items
        .filter((item) => {
          const withinRadius =
            item.distance_miles === null || item.distance_miles <= radius;
          const matchesZipDirectly =
            Boolean(zip) &&
            (item.zip === zip || Boolean(zipMatchedBizIds?.has(item.id)));
          const matchesTextDirectly =
            Boolean(textToken) &&
            (item.city.toLowerCase().includes(textToken) ||
              item.name.toLowerCase().includes(textToken));
          return withinRadius || matchesZipDirectly || matchesTextDirectly;
        })
        .sort(
          (a, b) => (a.distance_miles ?? 9999) - (b.distance_miles ?? 9999)
        );
    }

    const total = items.length;
    const paged = items
      .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
      .map(({ zip: _zip, ...rest }) => rest);

    return NextResponse.json({ items: paged, total });
  } catch (err) {
    return handleApiError(err);
  }
}
