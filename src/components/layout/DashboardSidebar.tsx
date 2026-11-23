"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Kanban,
  CalendarDays,
  Clock,
  Building2,
  ExternalLink,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

export const DASHBOARD_NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/leads", label: "Leads Pipeline", icon: Kanban },
  { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/dashboard/availability", label: "Availability", icon: Clock },
  { href: "/dashboard/profile", label: "Business Profile", icon: Building2 },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/logo.svg"
            alt="HVACConnect logo"
            width={30}
            height={30}
            className="size-7.5"
          />
          <span className="text-base font-bold tracking-tight text-card-foreground">
            HVAC<span className="text-primary">Connect</span>
          </span>
        </Link>
      </div>

      <nav
        aria-label="Dashboard navigation"
        className="flex-1 space-y-1 px-3 py-4"
      >
        {DASHBOARD_NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted hover:text-card-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}

        {session?.user?.role === "admin" && (
          <Link
            href="/admin"
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              pathname.startsWith("/admin")
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-card-foreground"
            )}
          >
            <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
            Admin Approvals
          </Link>
        )}
      </nav>

      <div className="border-t border-border p-3 space-y-2">
        <Link
          href="/search"
          className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-card-foreground"
        >
          <span>Public Marketplace</span>
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </Link>
        <div className="rounded-xl bg-background/80 px-3.5 py-2.5">
          <p className="truncate text-xs font-semibold text-card-foreground">
            {session?.user?.name || "HVAC Owner"}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {session?.user?.email}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="w-full justify-start gap-2 rounded-xl text-muted-foreground hover:text-destructive"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </Button>
      </div>
    </aside>
  );
}
