import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { errorJson, handleApiError, sanitizeText } from "@/lib/errors";

const patchLeadSchema = z.object({
  stage: z
    .enum(["new", "contacted", "booked", "completed", "cancelled"])
    .optional(),
  notes: z.string().max(5000).optional(),
  urgency: z.enum(["routine", "urgent", "emergency"]).optional(),
});

async function buildLeadDetail(
  leadId: string,
  business: typeof schema.businesses.$inferSelect
) {
  const [row] = await db
    .select({
      lead: schema.leads,
      customer: schema.customers,
    })
    .from(schema.leads)
    .innerJoin(
      schema.customers,
      eq(schema.leads.customerId, schema.customers.id)
    )
    .where(
      and(
        eq(schema.leads.id, leadId),
        eq(schema.leads.businessId, business.id)
      )
    )
    .limit(1);

  if (!row) return null;

  const [bookingRows, convRows] = await Promise.all([
    db
      .select()
      .from(schema.bookings)
      .where(
        and(
          eq(schema.bookings.leadId, row.lead.id),
          eq(schema.bookings.businessId, business.id)
        )
      )
      .limit(1),
    db
      .select()
      .from(schema.conversations)
      .where(
        and(
          eq(schema.conversations.leadId, row.lead.id),
          eq(schema.conversations.businessId, business.id)
        )
      )
      .limit(1),
  ]);

  let transcript: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    created_at: string;
  }> = [];

  if (convRows[0]) {
    const msgs = await db
      .select()
      .from(schema.messages)
      .where(eq(schema.messages.conversationId, convRows[0].id))
      .orderBy(asc(schema.messages.createdAt));

    transcript = msgs
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
        created_at: m.createdAt.toISOString(),
      }));
  }

  const booking = bookingRows[0]
    ? {
        id: bookingRows[0].id,
        business_id: business.id,
        business_name: business.name,
        business_slug: business.slug,
        business_timezone: business.timezone,
        customer_name: row.customer.name,
        service_type: row.lead.serviceType || "HVAC Service",
        start_at: bookingRows[0].startAt.toISOString(),
        end_at: bookingRows[0].endAt.toISOString(),
        status: bookingRows[0].status,
      }
    : null;

  return {
    id: row.lead.id,
    customer_name: row.customer.name,
    customer_phone: row.customer.phone,
    customer_email: row.customer.email,
    customer_address: row.customer.address,
    customer_zip: row.customer.zip,
    service_type: row.lead.serviceType,
    issue_summary: row.lead.issueSummary,
    system_type: row.lead.systemType,
    system_age: row.lead.systemAge,
    urgency: row.lead.urgency,
    stage: row.lead.stage,
    notes: row.lead.notes,
    created_at: row.lead.createdAt.toISOString(),
    transcript,
    booking,
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { business } = await requireOwner();
    const { id } = await context.params;
    const detail = await buildLeadDetail(id, business);
    if (!detail) {
      return errorJson("Lead not found", "NOT_FOUND", 404);
    }
    return NextResponse.json(detail);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { business } = await requireOwner();
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchLeadSchema.parse(body);

    const [existing] = await db
      .select()
      .from(schema.leads)
      .where(
        and(
          eq(schema.leads.id, id),
          eq(schema.leads.businessId, business.id)
        )
      )
      .limit(1);

    if (!existing) {
      return errorJson("Lead not found", "NOT_FOUND", 404);
    }

    await db
      .update(schema.leads)
      .set({
        stage: parsed.stage ?? existing.stage,
        notes:
          parsed.notes !== undefined
            ? sanitizeText(parsed.notes)
            : existing.notes,
        urgency: parsed.urgency ?? existing.urgency,
      })
      .where(eq(schema.leads.id, existing.id));

    const updated = await buildLeadDetail(existing.id, business);
    return NextResponse.json(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
