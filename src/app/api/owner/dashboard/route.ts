import { NextResponse } from "next/server";
import { DateTime } from "luxon";
import { and, asc, desc, eq, gte, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const { business } = await requireOwner();
    const tz = business.timezone || "America/Chicago";
    const nowInTz = DateTime.now().setZone(tz);
    const todayStartUtc = nowInTz.startOf("day").toUTC().toJSDate();
    const todayEndUtc = nowInTz.endOf("day").toUTC().toJSDate();
    const nowUtc = new Date();

    const [allLeads, activeBookings] = await Promise.all([
      db
        .select({
          lead: schema.leads,
          customer: schema.customers,
        })
        .from(schema.leads)
        .innerJoin(
          schema.customers,
          eq(schema.leads.customerId, schema.customers.id)
        )
        .where(eq(schema.leads.businessId, business.id))
        .orderBy(desc(schema.leads.createdAt)),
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
            ne(schema.bookings.status, "cancelled"),
            gte(schema.bookings.startAt, todayStartUtc)
          )
        )
        .orderBy(asc(schema.bookings.startAt)),
    ]);

    const stages = [
      "new",
      "contacted",
      "booked",
      "completed",
      "cancelled",
    ] as const;

    const stageCounts = stages.map((stage) => ({
      stage,
      count: allLeads.filter(({ lead }) => lead.stage === stage).length,
    }));

    const newLeads = allLeads.filter(({ lead }) => lead.stage === "new").length;
    const emergenciesCount = allLeads.filter(
      ({ lead }) =>
        lead.urgency === "emergency" &&
        lead.stage !== "completed" &&
        lead.stage !== "cancelled"
    ).length;

    const bookingsToday = activeBookings.filter(
      ({ booking }) =>
        booking.startAt >= todayStartUtc && booking.startAt <= todayEndUtc
    ).length;

    const upcomingRows = activeBookings.filter(
      ({ booking }) => booking.startAt >= nowUtc
    );

    const upcomingBookings = upcomingRows.slice(0, 6).map(
      ({ booking, lead, customer }) => ({
        id: booking.id,
        business_id: business.id,
        business_name: business.name,
        business_slug: business.slug,
        business_timezone: tz,
        customer_name: customer?.name ?? "Customer",
        service_type: lead?.serviceType ?? "HVAC Service",
        start_at: booking.startAt.toISOString(),
        end_at: booking.endAt.toISOString(),
        status: booking.status,
      })
    );

    const recentLeads = allLeads.slice(0, 8).map(({ lead, customer }) => ({
      id: lead.id,
      customer_name: customer.name,
      customer_phone: customer.phone,
      customer_email: customer.email,
      service_type: lead.serviceType,
      issue_summary: lead.issueSummary,
      system_type: lead.systemType,
      system_age: lead.systemAge,
      urgency: lead.urgency,
      stage: lead.stage,
      created_at: lead.createdAt.toISOString(),
    }));

    return NextResponse.json({
      new_leads: newLeads,
      bookings_today: bookingsToday,
      upcoming_bookings_count: upcomingRows.length,
      emergencies_count: emergenciesCount,
      leads_by_stage: stageCounts,
      upcoming_bookings: upcomingBookings,
      recent_leads: recentLeads,
      timezone: tz,
      // Aliases matching backend spec summary
      newLeads,
      bookingsToday,
      upcoming: upcomingRows.length,
      emergencyCount: emergenciesCount,
      leadsByStage: stageCounts,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
