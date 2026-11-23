import { sql, type AnyColumn } from "drizzle-orm";

export interface GeocodeResult {
  lat: number;
  lng: number;
  label: string;
}

const geocodeCache = new Map<string, { data: GeocodeResult; expiresAt: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export function haversineMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 3958.8; // Earth radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function haversineMilesSql(
  latCol: AnyColumn,
  lngCol: AnyColumn,
  targetLat: number,
  targetLng: number
) {
  return sql<number>`(
    3958.8 * 2 * ASIN(
      SQRT(
        POWER(SIN(RADIANS(${latCol} - ${targetLat}) / 2), 2) +
        COS(RADIANS(${targetLat})) * COS(RADIANS(${latCol})) *
        POWER(SIN(RADIANS(${lngCol} - ${targetLng}) / 2), 2)
      )
    )
  )`;
}

export async function geocodeAddress(
  query: string
): Promise<GeocodeResult | null> {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;

  const cached = geocodeCache.get(normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", `${query.trim()}, USA`);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "us");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "HVACConnect/1.0 (https://hvacconnect.app)",
        Accept: "application/json",
      },
      next: { revalidate: 86400 },
    });

    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;

    if (!data || data.length === 0) return null;

    const result: GeocodeResult = {
      lat: Number(data[0].lat),
      lng: Number(data[0].lon),
      label: data[0].display_name,
    };

    geocodeCache.set(normalized, {
      data: result,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return result;
  } catch (err) {
    console.warn("[GEOCODE_WARN]", err);
    return null;
  }
}
