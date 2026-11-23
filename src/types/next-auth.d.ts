import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    role?: "owner" | "admin" | "user";
    onboardingCompleted?: boolean;
    isDemo?: boolean;
    businessId?: string | null;
  }

  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: "owner" | "admin" | "user";
      onboardingCompleted: boolean;
      isDemo?: boolean;
      businessId?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "owner" | "admin" | "user";
    onboardingCompleted?: boolean;
    isDemo?: boolean;
    businessId?: string | null;
  }
}
