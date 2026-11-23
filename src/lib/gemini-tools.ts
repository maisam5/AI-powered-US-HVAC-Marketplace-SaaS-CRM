import { Type, type FunctionDeclaration } from "@google/genai";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getAvailableSlots } from "./slots";
import { createBooking, type CreatedBookingResult } from "./booking";
import { sendEmergencyAlertEmail } from "./email";

export const GEMINI_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "get_business_info",
    description:
      "Get this HVAC business's name, offered services, operating hours, 24/7 emergency availability, and service area summary.",
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: "check_service_area",
    description:
      "Check whether this HVAC business serves a given 5-digit US ZIP code.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        zip: {
          type: Type.STRING,
          description: "5-digit US ZIP code",
        },
      },
      required: ["zip"],
    },
  },
  {
    name: "get_available_slots",
    description:
      "Retrieve up to 6 real available appointment time slots between two ISO dates (YYYY-MM-DD).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        date_from: {
          type: Type.STRING,
          description: "Start date in YYYY-MM-DD format",
        },
        date_to: {
          type: Type.STRING,
          description: "End date in YYYY-MM-DD format",
        },
      },
      required: ["date_from", "date_to"],
    },
  },
  {
    name: "create_booking",
    description:
      "Book a confirmed HVAC appointment for the customer at one of the exact available slot_start_iso values returned by get_available_slots.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        customer_name: { type: Type.STRING },
        phone: { type: Type.STRING },
        email: { type: Type.STRING },
        address: { type: Type.STRING },
        zip: { type: Type.STRING },
        issue_summary: { type: Type.STRING },
        urgency: {
          type: Type.STRING,
          description: "One of: routine, urgent, emergency",
        },
        system_type: { type: Type.STRING },
        system_age: { type: Type.STRING },
        slot_start_iso: {
          type: Type.STRING,
          description: "Exact UTC ISO string from get_available_slots",
        },
      },
      required: [
        "customer_name",
        "phone",
        "email",
        "address",
        "zip",
        "issue_summary",
        "urgency",
        "slot_start_iso",
      ],
    },
  },
  {
    name: "flag_emergency",
    description:
      "Flag an urgent safety or HVAC emergency (e.g., gas smell, carbon monoxide, smoke, fire, or urgent no-heat/no-AC) and alert the business owner immediately.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: {
          type: Type.STRING,
          description: "Brief description of the emergency",
        },
      },
      required: ["reason"],
    },
  },
];

const bookingArgsSchema = z.object({
  customer_name: z.string().min(2),
  phone: z.string().min(7, "Please provide a valid phone number"),
  email: z.string().email("Please provide a valid email address"),
  address: z.string().min(3),
  zip: z.string().regex(/^\d{5}$/, "5-digit ZIP code required"),
  issue_summary: z.string().min(3),
  urgency: z.string().default("routine"),
  system_type: z.string().optional(),
  system_age: z.string().optional(),
  slot_start_iso: z.string().min(10),
});

export interface ToolExecutionContext {
  business: typeof schema.businesses.$inferSelect;
  conversationId: string;
  sessionId: string;
  leadId: string | null;
  onBookingCreated: (booking: CreatedBookingResult) => void;
}

export async function executeGeminiTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolExecutionContext
): Promise<Record<string, unknown>> {
  const { business } = ctx;

  if (name === "get_business_info") {
    const [rules, areas] = await Promise.all([
      db
        .select()
        .from(schema.availabilityRules)
        .where(eq(schema.availabilityRules.businessId, business.id)),
      db
        .select({ zipCode: schema.serviceAreas.zipCode })
        .from(schema.serviceAreas)
        .where(eq(schema.serviceAreas.businessId, business.id)),
    ]);

    return {
      name: business.name,
      phone: business.phone,
      city: business.city,
      state: business.state,
      timezone: business.timezone,
      is_24x7: business.is24x7,
      services: business.services,
      service_radius_miles: business.serviceRadiusMiles,
      service_zips_count: areas.length,
      hours: rules.map((r) => ({
        day_of_week: r.dayOfWeek,
        start_time: r.startTime,
        end_time: r.endTime,
      })),
    };
  }

  if (name === "check_service_area") {
    const zip = String(args.zip ?? "").trim();
    if (!/^\d{5}$/.test(zip)) {
      return { served: false, error: "Invalid 5-digit ZIP code" };
    }
    const match = await db
      .select({ id: schema.serviceAreas.id })
      .from(schema.serviceAreas)
      .where(
        and(
          eq(schema.serviceAreas.businessId, business.id),
          eq(schema.serviceAreas.zipCode, zip)
        )
      )
      .limit(1);

    const served = match.length > 0 || business.zip === zip;
    return {
      zip,
      served,
      message: served
        ? `Yes, ${business.name} serves ZIP ${zip}.`
        : `${business.name} does not list ZIP ${zip} in its primary service area.`,
    };
  }

  if (name === "get_available_slots") {
    const fromStr = String(args.date_from ?? "");
    const toStr = String(args.date_to ?? "");
    const fromDate = fromStr ? new Date(`${fromStr}T00:00:00Z`) : new Date();
    const toDate = toStr
      ? new Date(`${toStr}T23:59:59Z`)
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const slots = await getAvailableSlots(business.id, fromDate, toDate);
    return {
      timezone: business.timezone,
      slots: slots.slice(0, 6),
    };
  }

  if (name === "create_booking") {
    const parsed = bookingArgsSchema.safeParse(args);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid booking details",
      };
    }

    try {
      const booking = await createBooking({
        businessId: business.id,
        customerName: parsed.data.customer_name,
        customerPhone: parsed.data.phone,
        customerEmail: parsed.data.email,
        address: parsed.data.address,
        zip: parsed.data.zip,
        serviceType: "HVAC Service",
        issueSummary: parsed.data.issue_summary,
        urgency: parsed.data.urgency,
        systemType: parsed.data.system_type,
        systemAge: parsed.data.system_age,
        slotStartIso: parsed.data.slot_start_iso,
        source: "ai_chat",
        conversationId: ctx.conversationId,
      });

      ctx.onBookingCreated({
        id: booking.id,
        token: booking.token,
        start_at: booking.start_at,
        end_at: booking.end_at,
        leadId: booking.leadId,
      });

      return {
        success: true,
        booking_id: booking.id,
        start_at: booking.start_at,
        end_at: booking.end_at,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Could not create booking",
      };
    }
  }

  if (name === "flag_emergency") {
    const reason = String(args.reason ?? "Urgent HVAC safety issue");
    if (ctx.leadId) {
      await db
        .update(schema.leads)
        .set({ urgency: "emergency" })
        .where(eq(schema.leads.id, ctx.leadId));
    }
    if (business.email) {
      void sendEmergencyAlertEmail({
        to: business.email,
        businessName: business.name,
        reason,
        sessionId: ctx.sessionId,
      });
    }
    return { flagged: true, reason };
  }

  return { error: `Unknown tool: ${name}` };
}
