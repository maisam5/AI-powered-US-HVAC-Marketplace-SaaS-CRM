"use client";

import { useSession } from "next-auth/react";
import { Sparkles } from "lucide-react";

export function DemoBanner() {
  const { data: session } = useSession();
  const isDemo =
    session?.user?.isDemo ||
    session?.user?.email?.toLowerCase().includes("demo");

  if (!isDemo) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 sm:text-sm"
    >
      <Sparkles className="size-4 shrink-0 text-amber-600" aria-hidden="true" />
      <span>
        You are viewing a demo account — changes are for exploration and
        bookings are simulated.
      </span>
    </div>
  );
}
