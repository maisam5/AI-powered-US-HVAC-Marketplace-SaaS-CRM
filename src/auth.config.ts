import type { NextAuthConfig } from "next-auth";

export const authConfig: NextAuthConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [],
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role ?? "owner";
        token.onboardingCompleted = user.onboardingCompleted ?? false;
        token.isDemo = user.isDemo ?? false;
        token.businessId = user.businessId ?? null;
      }
      if (trigger === "update" && session) {
        if (typeof session.onboardingCompleted === "boolean") {
          token.onboardingCompleted = session.onboardingCompleted;
        }
        if (typeof session.businessId === "string") {
          token.businessId = session.businessId;
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = (token.role as "owner" | "admin" | "user") ?? "owner";
        session.user.onboardingCompleted = Boolean(token.onboardingCompleted);
        session.user.isDemo = Boolean(token.isDemo);
        session.user.businessId = (token.businessId as string | null) ?? null;
      }
      return session;
    },
  },
};
