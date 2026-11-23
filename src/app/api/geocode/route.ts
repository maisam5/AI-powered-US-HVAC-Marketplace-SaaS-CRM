import { NextRequest, NextResponse } from "next/server";
import { errorJson, handleApiError } from "@/lib/errors";
import { geocodeAddress } from "@/lib/geo";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    checkRateLimit(
      `geocode:${ip}`,
      60,
      60 * 60 * 1000,
      "Too many geocode requests. Please wait a moment."
    );

    const q = req.nextUrl.searchParams.get("q")?.trim();
    if (!q) {
      return errorJson("Query parameter 'q' is required", "MISSING_QUERY", 400);
    }

    const result = await geocodeAddress(q);
    if (!result) {
      return errorJson("Location not found", "GEOCODE_NOT_FOUND", 404);
    }

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
