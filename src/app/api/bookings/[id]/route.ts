import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { errorJson, handleApiError } from "@/lib/errors";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const token = req.nextUrl.searchParams.get("token")?.trim();

    if (!token) {
      return errorJson("Confirmation token is required", "TOKEN_REQUIRED", 400);
    }

    const [booking] = await db
      .select()
      .from(schema.bookings)
      .where(eq(schema.bookings.id, id))
      .limit(1);

    if (!booking || booking.confirmationToken !== token) {
      return errorJson("Booking not found or invalid token", "NOT_FOUND", 404);
    }

    const [business] = await db
      .select()
      .from(schema.businesses)
      .where(eq(schema.businesses.id, booking.businessId))
      .limit(1);

    if (!business) {
      return errorJson("Business not found", "NOT_FOUND", 404);
    }

    let customerName = "Valued Customer";
    let serviceType = "HVAC Service";
    let issueSummary: string | null = null;
    let urgency = "routine";

    if (booking.leadId) {
      const [lead] = await db
        .select()
        .from(schema.leads)
        .where(eq(schema.leads.id, booking.leadId))
        .limit(1);
      if (lead) {
        serviceType = lead.serviceType || serviceType;
        issueSummary = lead.issueSummary;
        urgency = lead.urgency;

        const [customer] = await db
          .select()
          .from(schema.customers)
          .where(eq(schema.customers.id, lead.customerId))
          .limit(1);
        if (customer) {
          customerName = customer.name;
        }
      }
    }

    return NextResponse.json({
      id: booking.id,
      business_id: business.id,
      business_name: business.name,
      business_slug: business.slug,
      business_phone: business.phone,
      business_address: `${business.address}, ${business.city}, ${business.state} ${business.zip}`,
      business_timezone: business.timezone,
      customer_name: customerName,
      service_type: serviceType,
      issue_summary: issueSummary,
      urgency,
      start_at: booking.startAt.toISOString(),
      end_at: booking.endAt.toISOString(),
      status: booking.status,
      created_at: booking.createdAt.toISOString(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
