import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/auth";
import { HttpError } from "./errors";
import { generateUniqueSlug } from "./slug";

export interface GoogleProfileInput {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string | null;
  picture?: string | null;
}

export interface LinkedUserResult {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: "owner" | "admin";
  onboardingCompleted: boolean;
  businessId: string | null;
}

/**
 * Links a verified Google account to an existing user by email (preserving role)
 * or creates a new owner user + pending business inside a transaction.
 */
export async function linkOrCreateGoogleUser(
  profile: GoogleProfileInput
): Promise<LinkedUserResult> {
  if (!profile.email_verified) {
    throw new HttpError(
      "Google email must be verified",
      "UNVERIFIED_EMAIL",
      403
    );
  }

  const normalizedEmail = profile.email.toLowerCase().trim();

  return db.transaction(async (tx) => {
    const existingUsers = await tx
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, normalizedEmail))
      .limit(1);

    if (existingUsers.length > 0) {
      const existing = existingUsers[0];
      const nextName = existing.name || profile.name || null;
      const nextImage = existing.image || profile.picture || null;

      await tx
        .update(schema.users)
        .set({
          googleId: existing.googleId || profile.sub,
          name: nextName,
          image: nextImage,
        })
        .where(eq(schema.users.id, existing.id));

      const bizRows = await tx
        .select({
          id: schema.businesses.id,
          onboardingCompleted: schema.businesses.onboardingCompleted,
        })
        .from(schema.businesses)
        .where(eq(schema.businesses.ownerId, existing.id))
        .limit(1);

      return {
        id: existing.id,
        email: existing.email,
        name: nextName,
        image: nextImage,
        role: (existing.role as "owner" | "admin") || "owner",
        onboardingCompleted: bizRows[0]?.onboardingCompleted ?? false,
        businessId: bizRows[0]?.id ?? null,
      };
    }

    const [createdUser] = await tx
      .insert(schema.users)
      .values({
        email: normalizedEmail,
        passwordHash: null,
        name: profile.name ?? normalizedEmail.split("@")[0],
        image: profile.picture ?? null,
        authProvider: "google",
        googleId: profile.sub,
        role: "owner",
      })
      .returning();

    const baseBizName = profile.name
      ? `${profile.name}'s HVAC`
      : "My HVAC Business";
    const slug = await generateUniqueSlug(baseBizName);

    const [createdBiz] = await tx
      .insert(schema.businesses)
      .values({
        ownerId: createdUser.id,
        name: baseBizName,
        slug,
        email: normalizedEmail,
        status: "pending",
        onboardingCompleted: false,
        subscriptionStatus: "trial",
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      })
      .returning();

    return {
      id: createdUser.id,
      email: createdUser.email,
      name: createdUser.name,
      image: createdUser.image,
      role: "owner",
      onboardingCompleted: false,
      businessId: createdBiz.id,
    };
  });
}

export async function requireOwner() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new HttpError("Authentication required", "UNAUTHORIZED", 401);
  }
  if (session.user.role !== "owner" && session.user.role !== "admin") {
    throw new HttpError("Owner access required", "FORBIDDEN", 403);
  }

  const [business] = await db
    .select()
    .from(schema.businesses)
    .where(eq(schema.businesses.ownerId, session.user.id))
    .limit(1);

  if (!business) {
    throw new HttpError("Business not found for owner", "NOT_FOUND", 404);
  }

  return { session, business };
}

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new HttpError("Authentication required", "UNAUTHORIZED", 401);
  }
  const [userRow] = await db
    .select({ role: schema.users.role })
    .from(schema.users)
    .where(eq(schema.users.id, session.user.id))
    .limit(1);

  if (userRow?.role !== "admin") {
    throw new HttpError("Admin access required", "FORBIDDEN", 403);
  }
  return session;
}

export function assertNotDemoDestructive(isDemo?: boolean) {
  if (isDemo) {
    throw new HttpError(
      "This destructive action is disabled in demo mode",
      "DEMO_RESTRICTED",
      403
    );
  }
}
