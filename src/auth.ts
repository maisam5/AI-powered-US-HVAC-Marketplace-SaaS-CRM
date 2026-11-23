import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authConfig } from "./auth.config";
import { linkOrCreateGoogleUser } from "@/lib/auth-helpers";
import { checkRateLimit } from "@/lib/rate-limit";

class GoogleAccountOnlyError extends CredentialsSignin {
  code = "This account uses Google sign-in";
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      clientId:
        process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID,
      clientSecret:
        process.env.AUTH_GOOGLE_SECRET ?? process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase().trim();
        checkRateLimit(
          `login:${email}`,
          20,
          15 * 60 * 1000,
          "Too many login attempts. Please wait a few minutes."
        );

        const [user] = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.email, email))
          .limit(1);

        if (!user) return null;

        if (!user.passwordHash) {
          throw new GoogleAccountOnlyError();
        }

        const valid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!valid) return null;

        const [biz] = await db
          .select({
            id: schema.businesses.id,
            onboardingCompleted: schema.businesses.onboardingCompleted,
          })
          .from(schema.businesses)
          .where(eq(schema.businesses.ownerId, user.id))
          .limit(1);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: (user.role as "owner" | "admin") ?? "owner",
          onboardingCompleted: biz?.onboardingCompleted ?? false,
          isDemo: email === "demo@hvacconnect.dev",
          businessId: biz?.id ?? null,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ account, profile, user }) {
      if (account?.provider === "google") {
        if (!profile?.email || !profile?.email_verified || !profile?.sub) {
          return false;
        }
        try {
          const linked = await linkOrCreateGoogleUser({
            sub: profile.sub,
            email: profile.email,
            email_verified: Boolean(profile.email_verified),
            name: profile.name,
            picture: (profile as { picture?: string }).picture,
          });
          user.id = linked.id;
          user.role = linked.role;
          user.onboardingCompleted = linked.onboardingCompleted;
          user.businessId = linked.businessId;
          user.isDemo = false;
          return true;
        } catch (err) {
          console.error("[GOOGLE_SIGNIN_ERROR]", err);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role ?? "owner";
        token.onboardingCompleted = user.onboardingCompleted ?? false;
        token.isDemo = user.isDemo ?? false;
        token.businessId = user.businessId ?? null;
      }

      if (trigger === "update") {
        if (token.sub) {
          const [userRow] = await db
            .select({ role: schema.users.role })
            .from(schema.users)
            .where(eq(schema.users.id, token.sub))
            .limit(1);
          if (userRow?.role) {
            token.role = userRow.role as "owner" | "admin";
          }

          const [biz] = await db
            .select({
              id: schema.businesses.id,
              onboardingCompleted: schema.businesses.onboardingCompleted,
            })
            .from(schema.businesses)
            .where(eq(schema.businesses.ownerId, token.sub))
            .limit(1);
          if (biz) {
            token.onboardingCompleted = biz.onboardingCompleted;
            token.businessId = biz.id;
          }
        }
        if (session && typeof session.onboardingCompleted === "boolean") {
          token.onboardingCompleted = session.onboardingCompleted;
        }
      }

      return token;
    },
  },
});
