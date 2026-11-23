import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const session = req.auth;

  // 1. Not logged in -> redirect to /login
  if (!session?.user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  const role = session.user.role;
  const onboardingCompleted = session.user.onboardingCompleted;

  // 2. Owner with onboardingCompleted=false -> redirect to /onboarding (except /onboarding itself)
  if (
    role === "owner" &&
    !onboardingCompleted &&
    !pathname.startsWith("/onboarding")
  ) {
    return NextResponse.redirect(new URL("/onboarding", req.url));
  }

  // 3. Owners with onboardingCompleted=true visiting /onboarding -> redirect to /dashboard
  if (pathname.startsWith("/onboarding") && onboardingCompleted) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/onboarding/:path*"],
};
