import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { createBooking } from "@/lib/booking";
import { handleApiError } from "@/lib/errors";

const createManualBookingSchema = z.object({
  customer_name: z.string().min(2),
  customer_phone: z.string().optional(),
  customer_email: z.string().email().optional().or(z.literal("")),
  service_type: z.string().min(1),
  issue_summary: z.string().optional(),
  urgency: z.enum(["routine", "urgent", "emergency"]).default("routine"),
  start_at: z.string().min(10),
  end_at: z.string().min(10),
});

export async function GET(req: NextRequest) {
  try {
    const { business } = await requireOwner();
    const fromParam = req.nextUrl.searchParams.get("from");
    const toParam = req.nextUrl.searchParams.get("to");

    const fromDate = fromParam
      ? new Date(fromParam)
      : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const toDate = toParam
      ? new Date(toParam)
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const [bookingRows, blockedRows] = await Promise.all([
      db
        .select({
          booking: schema.bookings,
          lead: schema.leads,
          customer: schema.customers,
        })
        .from(schema.bookings)
        .leftJoin(schema.leads, eq(schema.bookings.leadId, schema.leads.id))
        .leftJoin(
          schema.customers,
          eq(schema.leads.customerId, schema.customers.id)
        )
        .where(
          and(
            eq(schema.bookings.businessId, business.id),
            lte(schema.bookings.startAt, toDate),
            gte(schema.bookings.endAt, fromDate)
          )
        )
        .orderBy(asc(schema.bookings.startAt)),
      db
        .select()
        .from(schema.blockedTimes)
        .where(
          and(
            eq(schema.blockedTimes.businessId, business.id),
            lte(schema.blockedTimes.startAt, toDate),
            gte(schema.blockedTimes.endAt, fromDate)
          )
        )
        .orderBy(asc(schema.blockedTimes.startAt)),
    ]);

    return NextResponse.json({
      timezone: business.timezone,
      bookings: bookingRows.map(({ booking, lead, customer }) => ({
        id: booking.id,
        business_id: business.id,
        business_name: business.name,
        business_slug: business.slug,
        business_timezone: business.timezone,
        customer_name: customer?.name ?? "Customer",
        customer_phone: customer?.phone ?? undefined,
        customer_email: customer?.email ?? undefined,
        service_type: lead?.serviceType ?? "HVAC Service",
        issue_summary: lead?.issueSummary ?? null,
        urgency: (lead?.urgency as "routine" | "urgent" | "emergency") ?? "routine",
        start_at: booking.startAt.toISOString(),
        end_at: booking.endAt.toISOString(),
        status: booking.status,
        created_at: booking.createdAt.toISOString(),
      })),
      blocked_times: blockedRows.map((bt) => ({
        id: bt.id,
        start_at: bt.startAt.toISOString(),
        end_at: bt.endAt.toISOString(),
        reason: bt.reason,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { business } = await requireOwner();
    const body = await req.json();
    const parsed = createManualBookingSchema.parse(body);

    const created = await createBooking({
      businessId: business.id,
      customerName: parsed.customer_name,
      customerPhone: parsed.customer_phone,
      customerEmail: parsed.customer_email || undefined,
      serviceType: parsed.service_type,
      issueSummary: parsed.issue_summary,
      urgency: parsed.urgency,
      slotStartIso: parsed.start_at,
      slotEndIso: parsed.end_at,
      source: "manual",
    });

    return NextResponse.json(
      {
        id: created.id,
        business_id: business.id,
        business_name: business.name,
        business_slug: business.slug,
        business_timezone: business.timezone,
        customer_name: parsed.customer_name,
        service_type: parsed.service_type,
        issue_summary: parsed.issue_summary ?? null,
        urgency: parsed.urgency,
        start_at: created.start_at,
        end_at: created.end_at,
        status: "confirmed",
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
