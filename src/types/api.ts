export type ServiceType =
  | "AC Repair"
  | "Heating"
  | "Installation"
  | "Maintenance"
  | "24/7 Emergency"
  | "Duct Cleaning"
  | "Heat Pump"
  | "Thermostat";

export type LeadStage =
  | "new"
  | "contacted"
  | "booked"
  | "completed"
  | "cancelled";

export type LeadUrgency = "emergency" | "urgent" | "routine";

export type BookingStatus =
  | "confirmed"
  | "rescheduled"
  | "completed"
  | "cancelled";

export interface ApiErrorPayload {
  error: string;
  code: string;
}

export interface BusinessSummary {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  city: string;
  state: string;
  lat: number;
  lng: number;
  distance_miles?: number | null;
  services: string[];
  is_24x7: boolean;
  rating_avg: number;
  review_count: number;
}

export interface BusinessListResponse {
  items: BusinessSummary[];
  total: number;
}

export interface BusinessHour {
  day_of_week: number; // 0 = Sunday .. 6 = Saturday
  is_open: boolean;
  start_time: string; // "08:00"
  end_time: string; // "18:00"
}

export interface ReviewItem {
  id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface BusinessDetail extends BusinessSummary {
  description: string | null;
  phone: string;
  email: string;
  address: string;
  zip: string;
  timezone: string;
  radius_miles: number;
  service_zips: string[];
  hours: BusinessHour[];
  reviews: ReviewItem[];
  status?: "pending" | "approved" | "suspended" | "rejected";
}

export interface BusinessSearchParams {
  zip?: string;
  city?: string;
  lat?: number;
  lng?: number;
  radius?: number;
  service?: string;
  emergency?: boolean;
  rating?: number;
  q?: string;
  page?: number;
}

export interface GeocodeResponse {
  lat: number;
  lng: number;
  label: string;
}

export interface ChatBookingResult {
  id: string;
  token: string;
  start_at: string;
  end_at: string;
}

export interface ChatRequest {
  businessSlug: string;
  sessionId: string;
  message: string;
}

export interface ChatResponse {
  reply: string;
  booking?: ChatBookingResult;
  messagesLeft: number;
}

export interface BookingDetail {
  id: string;
  token?: string;
  business_id: string;
  business_name: string;
  business_slug: string;
  business_phone?: string;
  business_address?: string;
  business_timezone: string;
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  service_type: string;
  issue_summary?: string | null;
  urgency?: LeadUrgency;
  start_at: string;
  end_at: string;
  status: BookingStatus;
  created_at?: string;
}

export interface LeadSummary {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  service_type: string | null;
  issue_summary: string | null;
  system_type: string | null;
  system_age: string | null;
  urgency: LeadUrgency;
  stage: LeadStage;
  booking_id?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ChatTranscriptMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
  created_at?: string;
}

export interface LeadDetail extends LeadSummary {
  customer_address?: string | null;
  customer_zip?: string | null;
  notes: string | null;
  transcript: ChatTranscriptMessage[];
  booking?: BookingDetail | null;
}

export interface LeadsResponse {
  items: LeadSummary[];
  total: number;
}

export interface AvailabilitySchedule {
  timezone: string;
  slot_duration_minutes: number;
  max_parallel_jobs: number;
  hours: BusinessHour[];
}

export interface BlockedTime {
  id: string;
  start_at: string;
  end_at: string;
  reason: string | null;
}

export interface CreateBlockedTimePayload {
  start_at: string;
  end_at: string;
  reason?: string;
}

export interface OwnerBookingsResponse {
  bookings: BookingDetail[];
  blocked_times: BlockedTime[];
  timezone: string;
}

export interface CreateBookingPayload {
  customer_name: string;
  customer_phone?: string;
  customer_email?: string;
  service_type: string;
  issue_summary?: string;
  urgency?: LeadUrgency;
  start_at: string;
  end_at: string;
}

export interface UpdateBookingPayload {
  start_at?: string;
  end_at?: string;
  status?: BookingStatus;
  service_type?: string;
  issue_summary?: string;
}

export interface UpdateLeadPayload {
  stage?: LeadStage;
  notes?: string;
  urgency?: LeadUrgency;
}

export interface UpdateBusinessPayload {
  name: string;
  description?: string;
  logo_url?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  timezone?: string;
  services: string[];
  service_zips: string[];
  is_24x7: boolean;
  radius_miles: number;
}

export interface DashboardLeadStageCount {
  stage: LeadStage;
  count: number;
}

export interface DashboardData {
  new_leads: number;
  bookings_today: number;
  upcoming_bookings_count: number;
  emergencies_count: number;
  leads_by_stage: DashboardLeadStageCount[];
  upcoming_bookings: BookingDetail[];
  recent_leads: LeadSummary[];
  timezone: string;
}

export interface RegisterPayload {
  businessName: string;
  email: string;
  password: string;
  logoUrl?: string;
  phone?: string;
  city?: string;
  zip?: string;
}

export interface OnboardingPayload {
  businessName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  services: string[];
  is_24x7: boolean;
}

export interface AdminBusinessItem {
  id: string;
  slug: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  zip: string;
  services: string[];
  status: "pending" | "approved" | "suspended" | "rejected";
  created_at: string;
}

export interface AdminBusinessesResponse {
  items: AdminBusinessItem[];
  counts: {
    all: number;
    approved: number;
    pending: number;
    suspended: number;
    rejected: number;
  };
}

export interface AdminUserItem {
  id: string;
  email: string;
  name: string | null;
  role: "owner" | "admin";
  auth_provider: string;
  created_at: string;
}

export interface SubscriptionInfo {
  status: "trial" | "active" | "expired";
  trialEndsAt: string;
  subscriptionEndsAt: string | null;
  daysLeft: number;
  isBlocked: boolean;
  annualPriceUsd: number;
}
