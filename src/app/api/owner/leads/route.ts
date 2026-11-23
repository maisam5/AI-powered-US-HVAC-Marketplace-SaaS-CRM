import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { handleApiError } from "@/lib/errors";

export async function GET(req: NextRequest) {
  try {
    const { business } = await requireOwner();
    const stage = req.nextUrl.searchParams.get("stage")?.trim();
    const q = req.nextUrl.searchParams.get("q")?.trim();

    const conditions = [eq(schema.leads.businessId, business.id)];
    if (stage) {
      conditions.push(eq(schema.leads.stage, stage));
    }
    if (q) {
      conditions.push(
        or(
          ilike(schema.customers.name, `%${q}%`),
          ilike(schema.leads.issueSummary, `%${q}%`),
          ilike(schema.leads.serviceType, `%${q}%`)
        )!
      );
    }

    const rows = await db
      .select({
        lead: schema.leads,
        customer: schema.customers,
      })
      .from(schema.leads)
      .innerJoin(
        schema.customers,
        eq(schema.leads.customerId, schema.customers.id)
      )
      .where(and(...conditions))
      .orderBy(desc(schema.leads.createdAt));

    const items = rows.map(({ lead, customer }) => ({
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

    return NextResponse.json({ items, total: items.length });
  } catch (err) {
    return handleApiError(err);
  }
}
