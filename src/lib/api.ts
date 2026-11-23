import type {
  AdminBusinessItem,
  AdminBusinessesResponse,
  AdminUserItem,
  ApiErrorPayload,
  AvailabilitySchedule,
  BlockedTime,
  BookingDetail,
  BusinessDetail,
  BusinessListResponse,
  BusinessSearchParams,
  ChatRequest,
  ChatResponse,
  CreateBlockedTimePayload,
  CreateBookingPayload,
  DashboardData,
  GeocodeResponse,
  LeadDetail,
  LeadsResponse,
  OnboardingPayload,
  OwnerBookingsResponse,
  RegisterPayload,
  SubscriptionInfo,
  UpdateBookingPayload,
  UpdateBusinessPayload,
  UpdateLeadPayload,
} from "@/types/api";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = "UNKNOWN_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const headers = new Headers(options?.headers);
  if (
    options?.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = res.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const errPayload = payload as Partial<ApiErrorPayload> | null;
    throw new ApiClientError(
      errPayload?.error || `Request failed (${res.status})`,
      res.status,
      errPayload?.code || "HTTP_ERROR"
    );
  }

  return payload as T;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== "" && val !== null) {
      search.set(key, String(val));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  // Public Marketplace
  getBusinesses(params: BusinessSearchParams = {}) {
    const qs = buildQuery({
      zip: params.zip,
      city: params.city,
      lat: params.lat,
      lng: params.lng,
      radius: params.radius,
      service: params.service,
      emergency: params.emergency ? "true" : undefined,
      rating: params.rating,
      q: params.q,
      page: params.page,
    });
    return request<BusinessListResponse>(`/api/businesses${qs}`);
  },

  getBusinessBySlug(slug: string) {
    return request<BusinessDetail>(
      `/api/businesses/${encodeURIComponent(slug)}`
    );
  },

  geocode(q: string) {
    return request<GeocodeResponse>(
      `/api/geocode${buildQuery({ q })}`
    );
  },

  sendChatMessage(body: ChatRequest) {
    return request<ChatResponse>("/api/chat", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  getBookingByToken(id: string, token: string) {
    return request<BookingDetail>(
      `/api/bookings/${encodeURIComponent(id)}${buildQuery({ token })}`
    );
  },

  // Auth
  register(body: RegisterPayload) {
    return request<{ ok: boolean; userId?: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  demoLogin() {
    return request<{ ok: boolean; email?: string; redirectTo?: string }>(
      "/api/demo/login",
      {
        method: "POST",
      }
    );
  },

  completeOnboarding(body: OnboardingPayload) {
    return request<{ ok: boolean; businessId?: string }>(
      "/api/owner/onboarding",
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    );
  },

  // Owner Dashboard
  getDashboard() {
    return request<DashboardData>("/api/owner/dashboard");
  },

  getOwnerSubscription() {
    return request<SubscriptionInfo>("/api/owner/subscription");
  },

  startStripeCheckout() {
    return request<{ url: string }>("/api/owner/subscription", {
      method: "POST",
    });
  },

  verifyStripeCheckout(sessionId: string) {
    return request<SubscriptionInfo>("/api/owner/subscription/verify", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    });
  },

  getOwnerBusiness() {
    return request<BusinessDetail>("/api/owner/business");
  },

  updateOwnerBusiness(body: UpdateBusinessPayload) {
    return request<BusinessDetail>("/api/owner/business", {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },

  getAvailability() {
    return request<AvailabilitySchedule>("/api/owner/availability");
  },

  updateAvailability(body: AvailabilitySchedule) {
    return request<AvailabilitySchedule>("/api/owner/availability", {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },

  getBlockedTimes() {
    return request<{ items: BlockedTime[] }>("/api/owner/blocked-times");
  },

  createBlockedTime(body: CreateBlockedTimePayload) {
    return request<BlockedTime>("/api/owner/blocked-times", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  deleteBlockedTime(id: string) {
    return request<{ ok: boolean }>(
      `/api/owner/blocked-times/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
  },

  getOwnerBookings(from: string, to: string) {
    return request<OwnerBookingsResponse>(
      `/api/owner/bookings${buildQuery({ from, to })}`
    );
  },

  createOwnerBooking(body: CreateBookingPayload) {
    return request<BookingDetail>("/api/owner/bookings", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  updateOwnerBooking(id: string, body: UpdateBookingPayload) {
    return request<BookingDetail>(
      `/api/owner/bookings/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      }
    );
  },

  getOwnerLeads(params: { stage?: string; q?: string } = {}) {
    return request<LeadsResponse>(
      `/api/owner/leads${buildQuery({ stage: params.stage, q: params.q })}`
    );
  },

  getOwnerLeadById(id: string) {
    return request<LeadDetail>(`/api/owner/leads/${encodeURIComponent(id)}`);
  },

  updateOwnerLead(id: string, body: UpdateLeadPayload) {
    return request<LeadDetail>(`/api/owner/leads/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  // Admin
  getAdminBusinesses(
    status: "all" | "pending" | "approved" | "suspended" | "rejected" = "all",
    q?: string
  ) {
    return request<AdminBusinessesResponse>(
      `/api/admin/businesses${buildQuery({ status, q })}`
    );
  },

  updateAdminBusinessStatus(
    id: string,
    status: "approved" | "suspended" | "rejected" | "pending"
  ) {
    return request<AdminBusinessItem>(
      `/api/admin/businesses/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );
  },

  getAdminUsers() {
    return request<{ items: AdminUserItem[] }>("/api/admin/users");
  },

  updateAdminUserRole(id: string, role: "owner" | "admin") {
    return request<AdminUserItem>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }
    );
  },
};

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
