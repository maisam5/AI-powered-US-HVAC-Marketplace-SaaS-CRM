import { NextRequest, NextResponse } from "next/server";
import { encode } from "next-auth/jwt";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { auth } from "@/auth";
import { errorJson, handleApiError } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const adminLoginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ isAdmin: false, email: null });
    }

    const [userRow] = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        role: schema.users.role,
      })
      .from(schema.users)
      .where(eq(schema.users.id, session.user.id))
      .limit(1);

    return NextResponse.json({
      isAdmin: userRow?.role === "admin",
      email: userRow?.email ?? null,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    checkRateLimit(
      `admin-login:${ip}`,
      20,
      15 * 60 * 1000,
      "Too many admin login attempts. Please try again later."
    );

    const secret = process.env.AUTH_SECRET;
    if (!secret) {
      return errorJson(
        "Server authentication secret is not configured.",
        "CONFIG_ERROR",
        500
      );
    }

    const body = await req.json();
    const parsed = adminLoginSchema.parse(body);
    const normalizedEmail = parsed.email.toLowerCase().trim();

    const [user] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, normalizedEmail))
      .limit(1);

    if (!user || user.role !== "admin") {
      return errorJson(
        "This email does not have admin privileges in Neon DB.",
        "ADMIN_ACCESS_DENIED",
        403
      );
    }

    const [biz] = await db
      .select({
        id: schema.businesses.id,
        onboardingCompleted: schema.businesses.onboardingCompleted,
      })
      .from(schema.businesses)
      .where(eq(schema.businesses.ownerId, user.id))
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
        sub: user.id,
        email: user.email,
        name: user.name,
        picture: user.image,
        role: "admin",
        onboardingCompleted: biz?.onboardingCompleted ?? true,
        isDemo: false,
        businessId: biz?.id ?? null,
      },
      maxAge: 60 * 60 * 24 * 7,
    });

    const response = NextResponse.json({
      ok: true,
      email: user.email,
      role: "admin",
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
