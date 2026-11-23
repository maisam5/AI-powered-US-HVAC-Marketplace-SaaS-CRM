import crypto from "node:crypto";
import { DateTime } from "luxon";
import { and, eq, gt, lt, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { HttpError, sanitizeText } from "./errors";
import {
  sendBookingConfirmationCustomerEmail,
  sendNewBookingOwnerEmail,
} from "./email";

export interface CreateBookingInput {
  businessId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  address?: string;
  zip?: string;
  serviceType: string;
  issueSummary?: string;
  urgency?: string;
  systemType?: string;
  systemAge?: string;
  slotStartIso: string;
  slotEndIso?: string;
  source?: string;
  conversationId?: string;
}

export interface CreatedBookingResult {
  id: string;
  token: string;
  start_at: string;
  end_at: string;
  leadId: string;
}

function normalizeUrgency(raw?: string): "routine" | "urgent" | "emergency" {
  const val = (raw || "").toLowerCase();
  if (val === "emergency") return "emergency";
  if (val === "urgent" || val === "high") return "urgent";
  return "routine";
}

export async function createBooking(
  input: CreateBookingInput
): Promise<CreatedBookingResult> {
  const slotStart = new Date(input.slotStartIso);
  if (Number.isNaN(slotStart.getTime())) {
    throw new HttpError("Invalid slot start time", "INVALID_SLOT", 400);
  }

  let businessEmail = "";
  let businessName = "";
  let businessPhone = "";
  let businessAddress = "";
  let businessTimezone = "America/Chicago";

  const result = await db.transaction(async (tx) => {
    // Lock business row to serialize concurrent bookings for the same business
    const lockedRes = await tx.execute(
      sql`SELECT id, name, phone, email, address, city, state, zip, timezone FROM businesses WHERE id = ${input.businessId} FOR UPDATE`
    );
    const bizRow = lockedRes.rows[0] as
      | {
          id: string;
          name: string;
          phone: string;
          email: string;
          address: string;
          city: string;
          state: string;
          zip: string;
          timezone: string;
        }
      | undefined;

    if (!bizRow) {
      throw new HttpError("Business not found", "NOT_FOUND", 404);
    }

    businessEmail = bizRow.email;
    businessName = bizRow.name;
    businessPhone = bizRow.phone;
    businessAddress = `${bizRow.address}, ${bizRow.city}, ${bizRow.state} ${bizRow.zip}`;
    businessTimezone = bizRow.timezone || "America/Chicago";

    const rules = await tx
      .select()
      .from(schema.availabilityRules)
      .where(eq(schema.availabilityRules.businessId, input.businessId));

    const dtInTz = DateTime.fromJSDate(slotStart, { zone: "utc" }).setZone(
      businessTimezone
    );
    const dow = dtInTz.weekday === 7 ? 0 : dtInTz.weekday;
    const matchingRule = rules.find((r) => r.dayOfWeek === dow);
    const slotMinutes = matchingRule?.slotMinutes ?? 120;
    const maxParallelJobs = Math.max(1, matchingRule?.maxParallelJobs ?? 1);

    const slotEnd = input.slotEndIso
      ? new Date(input.slotEndIso)
      : new Date(slotStart.getTime() + slotMinutes * 60_000);

    // Check blocked times inside transaction
    const overlappingBlocks = await tx
      .select({ id: schema.blockedTimes.id })
      .from(schema.blockedTimes)
      .where(
        and(
          eq(schema.blockedTimes.businessId, input.businessId),
          lt(schema.blockedTimes.startAt, slotEnd),
          gt(schema.blockedTimes.endAt, slotStart)
        )
      )
      .limit(1);

    if (overlappingBlocks.length > 0) {
      throw new HttpError(
        "This time slot is blocked by the business.",
        "SLOT_BLOCKED",
        409
      );
    }

    // Check active overlapping bookings inside transaction
    const overlappingBookings = await tx
      .select({ id: schema.bookings.id })
      .from(schema.bookings)
      .where(
        and(
          eq(schema.bookings.businessId, input.businessId),
          ne(schema.bookings.status, "cancelled"),
          lt(schema.bookings.startAt, slotEnd),
          gt(schema.bookings.endAt, slotStart)
        )
      );

    if (overlappingBookings.length >= maxParallelJobs) {
      throw new HttpError(
        "That time slot was just booked. Please pick another available slot.",
        "SLOT_UNAVAILABLE",
        409
      );
    }

    // Create or reuse customer
    let customerId: string | null = null;
    if (input.customerEmail) {
      const existingCust = await tx
        .select({ id: schema.customers.id })
        .from(schema.customers)
        .where(
          and(
            eq(schema.customers.businessId, input.businessId),
            eq(schema.customers.email, input.customerEmail.toLowerCase().trim())
          )
        )
        .limit(1);
      if (existingCust[0]) {
        customerId = existingCust[0].id;
      }
    }

    if (!customerId) {
      const [newCustomer] = await tx
        .insert(schema.customers)
        .values({
          businessId: input.businessId,
          name: sanitizeText(input.customerName),
          phone: input.customerPhone ? sanitizeText(input.customerPhone) : null,
          email: input.customerEmail
            ? input.customerEmail.toLowerCase().trim()
            : null,
          address: input.address ? sanitizeText(input.address) : null,
          zip: input.zip ? sanitizeText(input.zip) : null,
        })
        .returning({ id: schema.customers.id });
      customerId = newCustomer.id;
    }

    const urgency = normalizeUrgency(input.urgency);

    const [newLead] = await tx
      .insert(schema.leads)
      .values({
        businessId: input.businessId,
        customerId,
        stage: "booked",
        serviceType: sanitizeText(input.serviceType),
        issueSummary: input.issueSummary
          ? sanitizeText(input.issueSummary)
          : null,
        urgency,
        systemType: input.systemType ? sanitizeText(input.systemType) : null,
        systemAge: input.systemAge ? sanitizeText(input.systemAge) : null,
        source: input.source || "ai_chat",
      })
      .returning({ id: schema.leads.id });

    const confirmationToken = crypto.randomBytes(24).toString("hex");

    const [newBooking] = await tx
      .insert(schema.bookings)
      .values({
        businessId: input.businessId,
        leadId: newLead.id,
        startAt: slotStart,
        endAt: slotEnd,
        status: "confirmed",
        confirmationToken,
      })
      .returning();

    if (input.conversationId) {
      await tx
        .update(schema.conversations)
        .set({ leadId: newLead.id })
        .where(eq(schema.conversations.id, input.conversationId));
    }

    return {
      id: newBooking.id,
      token: confirmationToken,
      start_at: newBooking.startAt.toISOString(),
      end_at: newBooking.endAt.toISOString(),
      leadId: newLead.id,
    };
  });

  // Fire-and-forget confirmation emails
  const appUrl =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://ai-powered-hvac-marketplace-saas-cr.vercel.app";
  const bookingUrl = `${appUrl}/booking/${result.id}?token=${result.token}`;

  if (input.customerEmail) {
    void sendBookingConfirmationCustomerEmail({
      to: input.customerEmail,
      customerName: input.customerName,
      businessName,
      businessPhone,
      businessAddress,
      timezone: businessTimezone,
      serviceType: input.serviceType,
      startAtIso: result.start_at,
      bookingUrl,
    });
  }

  if (businessEmail) {
    void sendNewBookingOwnerEmail({
      to: businessEmail,
      businessName,
      customerName: input.customerName,
      customerPhone: input.customerPhone || "Not provided",
      customerEmail: input.customerEmail || "Not provided",
      issueSummary: input.issueSummary || input.serviceType,
      urgency: normalizeUrgency(input.urgency),
      timezone: businessTimezone,
      startAtIso: result.start_at,
    });
  }

  return result;
}
