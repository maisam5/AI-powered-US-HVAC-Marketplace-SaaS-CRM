import { NextRequest, NextResponse } from "next/server";
import { encode } from "next-auth/jwt";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { errorJson, handleApiError } from "@/lib/errors";

const DEMO_EMAIL = "demo@hvacconnect.dev";

export async function POST(req: NextRequest) {
  try {
    if (process.env.DEMO_MODE !== "true") {
      return errorJson(
        "Demo mode is disabled on this server.",
        "DEMO_DISABLED",
        403
      );
    }

    const secret = process.env.AUTH_SECRET;
    if (!secret) {
      return errorJson(
        "Server authentication secret is not configured.",
        "CONFIG_ERROR",
        500
      );
    }

    const [demoUser] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, DEMO_EMAIL))
      .limit(1);

    if (!demoUser) {
      return errorJson(
        "Demo account not found. Please run the database seed script.",
        "DEMO_NOT_SEEDED",
        404
      );
    }

    const [biz] = await db
      .select({
        id: schema.businesses.id,
        onboardingCompleted: schema.businesses.onboardingCompleted,
      })
      .from(schema.businesses)
      .where(eq(schema.businesses.ownerId, demoUser.id))
      .limit(1);

    const isSecure =
      req.nextUrl.protocol === "https:" ||
      process.env.NODE_ENV === "production";
    const cookieName = isSecure
      ? "__Secure-authjs.session-token"
      : "authjs.session-token";

    const token = await encode({
      secret,
      salt: cookieName,
      token: {
        sub: demoUser.id,
        email: demoUser.email,
        name: demoUser.name,
        picture: demoUser.image,
        role: (demoUser.role as "owner" | "admin") || "owner",
        onboardingCompleted: biz?.onboardingCompleted ?? true,
        isDemo: true,
        businessId: biz?.id ?? null,
      },
      maxAge: 60 * 60 * 24 * 7,
    });

    const response = NextResponse.json({
      ok: true,
      email: demoUser.email,
      redirectTo: "/dashboard",
    });

    response.cookies.set(cookieName, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: isSecure,
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
