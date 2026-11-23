import { HttpError } from "./errors";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  friendlyMessage = "Too many requests. Please try again later."
): { remaining: number } {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { remaining: limit - 1 };
  }

  if (existing.count >= limit) {
    throw new HttpError(friendlyMessage, "RATE_LIMITED", 429);
  }

  existing.count += 1;
  return { remaining: Math.max(0, limit - existing.count) };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headers.get("x-real-ip") || "unknown";
}
