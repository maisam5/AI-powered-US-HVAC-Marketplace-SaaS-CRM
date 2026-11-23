"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  Ban,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import {
  useAdminBusinesses,
  useAdminUsers,
  useUpdateAdminBusinessStatus,
  useUpdateAdminUserRole,
} from "@/hooks/use-dashboard";
import { formatRelativeTime } from "@/lib/time";
import { cn } from "cn";

type BusinessFilterStatus =
  | "all"
  | "approved"
  | "pending"
  | "suspended"
  | "rejected";

const STATUS_BADGE_STYLES: Record<string, string> = {
  approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  suspended: "border-red-200 bg-red-50 text-red-800",
  rejected: "border-slate-200 bg-slate-100 text-slate-600",
};

function AdminEmailLoginGate({
  onSuccess,
}: {
  onSuccess: () => void;
}) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || "Admin access denied");
        return;
      }
      toast.success("Admin access verified!");
      onSuccess();
    } catch {
      toast.error("Failed to verify admin email");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-md sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
            <Lock className="size-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
            Admin Dashboard Access
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Enter admin email to access
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">Admin Email</Label>
            <Input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="h-11 rounded-xl"
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="h-11 w-full gap-2 rounded-xl font-semibold"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Verifying...
              </>
            ) : (
              <>
                <ShieldCheck className="size-4" aria-hidden="true" />
                Sign in as Admin
              </>
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to HVACConnect
          </Link>
        </div>
      </div>
    </div>
  );
}

function AdminDashboardContent() {
  const { data: session } = useSession();
  const [statusFilter, setStatusFilter] = useState<BusinessFilterStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const businessesQuery = useAdminBusinesses(
    statusFilter,
    searchQuery.trim() || undefined
  );
  const updateBusinessStatus = useUpdateAdminBusinessStatus();

  const usersQuery = useAdminUsers();
  const updateUserRole = useUpdateAdminUserRole();

  const items = businessesQuery.data?.items ?? [];
  const counts = businessesQuery.data?.counts ?? {
    all: 0,
    approved: 0,
    pending: 0,
    suspended: 0,
    rejected: 0,
  };
  const users = usersQuery.data?.items ?? [];

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
              <ShieldCheck className="size-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
                Admin Dashboard
              </h1>
              <p className="text-sm text-muted-foreground">
                Manage all registered HVAC businesses, suspend accounts, and
                assign admin roles.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/search"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "gap-1.5 rounded-xl"
              )}
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              Marketplace
            </Link>
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "gap-1.5 rounded-xl"
              )}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Owner Dashboard
            </Link>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Businesses"
            value={counts.all}
            subtitle="All registered contractors"
            icon={Building2}
          />
          <StatCard
            title="Approved & Live"
            value={counts.approved}
            subtitle="Visible on marketplace"
            icon={CheckCircle2}
          />
          <StatCard
            title="Pending Review"
            value={counts.pending}
            subtitle="Awaiting approval"
            icon={Clock}
            tone="accent"
          />
          <StatCard
            title="Suspended"
            value={counts.suspended}
            subtitle="Hidden from marketplace"
            icon={ShieldAlert}
            tone="danger"
          />
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="businesses" className="space-y-5">
          <TabsList className="grid w-full max-w-md grid-cols-2 rounded-xl">
            <TabsTrigger value="businesses" className="gap-2 rounded-lg">
              <Building2 className="size-4" aria-hidden="true" />
              Businesses ({counts.all})
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-2 rounded-lg">
              <Users className="size-4" aria-hidden="true" />
              Users &amp; Roles ({users.length})
            </TabsTrigger>
          </TabsList>

          {/* Businesses Tab */}
          <TabsContent value="businesses" className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: "all", label: `All (${counts.all})` },
                    { key: "approved", label: `Approved (${counts.approved})` },
                    { key: "pending", label: `Pending (${counts.pending})` },
                    {
                      key: "suspended",
                      label: `Suspended (${counts.suspended})`,
                    },
                    { key: "rejected", label: `Rejected (${counts.rejected})` },
                  ] as const
                ).map((tab) => (
                  <Button
                    key={tab.key}
                    type="button"
                    size="xs"
                    variant={statusFilter === tab.key ? "default" : "outline"}
                    onClick={() => setStatusFilter(tab.key)}
                    className="rounded-full"
                  >
                    {tab.label}
                  </Button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, city, ZIP..."
                  aria-label="Search businesses"
                  className="h-9 rounded-xl bg-background/60 pl-9"
                />
              </div>
            </div>

            {businessesQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-28 w-full rounded-2xl" />
                <Skeleton className="h-28 w-full rounded-2xl" />
                <Skeleton className="h-28 w-full rounded-2xl" />
              </div>
            ) : businessesQuery.isError ? (
              <ErrorState
                title="Couldn't load businesses"
                onRetry={() => businessesQuery.refetch()}
              />
            ) : items.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No businesses match this filter"
                description="Try switching status tabs or clearing your search query."
              />
            ) : (
              <div className="space-y-3">
                {items.map((biz) => (
                  <div
                    key={biz.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs lg:flex-row lg:items-center"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-card-foreground">
                          {biz.name}
                        </h2>
                        <Badge
                          className={cn(
                            "rounded-full border capitalize",
                            STATUS_BADGE_STYLES[biz.status] ??
                              STATUS_BADGE_STYLES.pending
                          )}
                        >
                          {biz.status}
                        </Badge>
                      </div>

                      <p className="text-sm text-muted-foreground break-words">
                        {[biz.city, biz.state, biz.zip].filter(Boolean).join(", ") ||
                          "Location not set"}{" "}
                        · {biz.phone || "No phone"} · {biz.email}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {biz.services.slice(0, 5).map((svc) => (
                          <span
                            key={svc}
                            className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs text-muted-foreground"
                          >
                            {svc}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap shrink-0 items-center gap-2">
                      {biz.status === "approved" && (
                        <Link
                          href={`/business/${biz.slug}`}
                          className={cn(
                            buttonVariants({ variant: "ghost", size: "sm" }),
                            "gap-1 rounded-xl text-primary"
                          )}
                        >
                          View
                          <ExternalLink className="size-3.5" />
                        </Link>
                      )}

                      {biz.status !== "approved" && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={updateBusinessStatus.isPending}
                          onClick={() =>
                            updateBusinessStatus.mutate({
                              id: biz.id,
                              status: "approved",
                            })
                          }
                          className="gap-1.5 rounded-xl font-semibold"
                        >
                          <Check className="size-4" />
                          {biz.status === "suspended" ? "Reactivate" : "Approve"}
                        </Button>
                      )}

                      {biz.status !== "suspended" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={updateBusinessStatus.isPending}
                          onClick={() =>
                            updateBusinessStatus.mutate({
                              id: biz.id,
                              status: "suspended",
                            })
                          }
                          className="gap-1.5 rounded-xl border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <Ban className="size-4" />
                          Suspend
                        </Button>
                      )}

                      {biz.status === "pending" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={updateBusinessStatus.isPending}
                          onClick={() =>
                            updateBusinessStatus.mutate({
                              id: biz.id,
                              status: "rejected",
                            })
                          }
                          className="gap-1 rounded-xl text-muted-foreground hover:text-destructive"
                        >
                          <X className="size-4" />
                          Reject
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Users & Roles Tab */}
          <TabsContent value="users" className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 text-xs text-muted-foreground shadow-xs">
              Assign or revoke <strong>admin</strong> access for any registered
              user. You can also set{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-card-foreground">
                role = &apos;admin&apos;
              </code>{" "}
              directly in the Neon{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-card-foreground">
                users
              </code>{" "}
              table and sign in with that email at{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-card-foreground">
                /admin
              </code>
              .
            </div>

            {usersQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-2xl" />
                <Skeleton className="h-20 w-full rounded-2xl" />
              </div>
            ) : usersQuery.isError ? (
              <ErrorState
                title="Couldn't load users"
                onRetry={() => usersQuery.refetch()}
              />
            ) : users.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No users found"
                description="Registered users will appear here."
              />
            ) : (
              <div className="divide-y divide-border rounded-2xl border border-border bg-card shadow-xs">
                {users.map((u) => {
                  const isSelf = u.id === session?.user?.id;
                  const isAdmin = u.role === "admin";
                  return (
                    <div
                      key={u.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-card-foreground">
                            {u.name || u.email}
                          </p>
                          <Badge
                            className={cn(
                              "rounded-full border capitalize",
                              isAdmin
                                ? "border-primary/30 bg-secondary text-primary"
                                : "border-border bg-background text-muted-foreground"
                            )}
                          >
                            {u.role}
                          </Badge>
                          <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] capitalize text-muted-foreground">
                            {u.auth_provider}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {u.email} · Joined {formatRelativeTime(u.created_at)}
                        </p>
                      </div>

                      <div className="shrink-0">
                        {isAdmin ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isSelf || updateUserRole.isPending}
                            onClick={() =>
                              updateUserRole.mutate({
                                id: u.id,
                                role: "owner",
                              })
                            }
                            className="rounded-xl text-xs"
                          >
                            {isSelf ? "Current Admin" : "Set as Owner"}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            disabled={updateUserRole.isPending}
                            onClick={() =>
                              updateUserRole.mutate({
                                id: u.id,
                                role: "admin",
                              })
                            }
                            className="gap-1.5 rounded-xl text-xs font-semibold"
                          >
                            <ShieldCheck className="size-3.5" />
                            Make Admin
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const checkAdminStatus = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/admin/login");
      const data = (await res.json()) as { isAdmin?: boolean };
      setIsAdmin(Boolean(data.isAdmin));
    } catch {
      setIsAdmin(false);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void checkAdminStatus();
  }, []);

  if (checking) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-12 sm:px-6">
        <Skeleton className="h-12 w-64 rounded-xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <AdminEmailLoginGate
        onSuccess={() => {
          window.location.assign("/admin");
        }}
      />
    );
  }

  return <AdminDashboardContent />;
}
