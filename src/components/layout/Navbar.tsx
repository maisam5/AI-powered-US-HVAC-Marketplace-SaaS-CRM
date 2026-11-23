"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Menu, X, LayoutDashboard, LogOut, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { RegisterBusinessDialog } from "@/components/auth/RegisterBusinessDialog";
import { cn } from "cn";

export function Navbar() {
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthenticated = status === "authenticated" && Boolean(session?.user);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Image
            src="/logo.svg"
            alt="HVACConnect logo"
            width={34}
            height={34}
            className="size-8.5"
            priority
          />
          <span className="text-lg font-bold tracking-tight text-card-foreground">
            HVAC<span className="text-primary">Connect</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 md:flex"
        >
          <Link
            href="/search"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Find HVAC Pros
          </Link>
          <Link
            href="/search?emergency=true"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-accent"
          >
            24/7 Emergency
          </Link>
          <Link
            href="/#how-it-works"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            How it works
          </Link>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <>
              {session?.user?.role === "admin" && (
                <Link
                  href="/admin"
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    "gap-1.5"
                  )}
                >
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "gap-1.5 rounded-xl px-4"
                )}
              >
                <LayoutDashboard className="size-4" aria-hidden="true" />
                Dashboard
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="gap-1.5 text-muted-foreground"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "rounded-xl px-3.5"
                )}
              >
                Owner Sign In
              </Link>
              <RegisterBusinessDialog
                trigger={
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 px-4 font-semibold"
                  >
                    List your business
                  </Button>
                }
              />
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-border bg-card px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3">
            <Link
              href="/search"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-card-foreground hover:bg-muted"
            >
              Find HVAC Pros
            </Link>
            <Link
              href="/search?emergency=true"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-card-foreground hover:bg-muted"
            >
              24/7 Emergency
            </Link>
            <Link
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-card-foreground hover:bg-muted"
            >
              How it works
            </Link>
            <div className="my-1 border-t border-border" />
            {isAuthenticated ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "default" }),
                    "w-full justify-center rounded-xl"
                  )}
                >
                  Go to Dashboard
                </Link>
                <Button
                  variant="outline"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full rounded-xl"
                >
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "w-full justify-center rounded-xl"
                  )}
                >
                  Owner Sign In
                </Link>
                <RegisterBusinessDialog
                  trigger={
                    <Button
                      type="button"
                      className="w-full justify-center rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
                    >
                      List your business
                    </Button>
                  }
                />
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
