import crypto from "node:crypto";
import { DateTime } from "luxon";
import { and, asc, eq, gt, lt, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { sanitizeText } from "./errors";
import { sendEmergencyAlertEmail, sendNewBookingOwnerEmail } from "./email";
import { getAvailableSlots } from "./slots";

const ASK_DETAILS_PROMPT =
  "Don't worry, we will fix it! Please provide your details: your name, phone number, house number, street, city name, and 5-digit ZIP code.";

const ASK_DATE_MARKER = "preferred appointment date and time";

function inferUrgency(text: string): "routine" | "urgent" | "emergency" {
  const lower = text.toLowerCase();
  if (
    /\b(gas|carbon monoxide|smoke|fire|sparking|flooding|emergency)\b/.test(
      lower
    )
  ) {
    return "emergency";
  }
  if (
    /\b(urgent|asap|not cooling|won't turn on|no heat|no ac|broken)\b/.test(
      lower
    )
  ) {
    return "urgent";
  }
  return "routine";
}

function inferServiceType(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("emergency")) return "24/7 Emergency";
  if (lower.includes("ac") || lower.includes("cool")) return "AC Repair";
  if (lower.includes("furnace") || lower.includes("heat")) return "Heating";
  if (lower.includes("thermostat")) return "Thermostat";
  if (lower.includes("duct")) return "Duct Cleaning";
  if (lower.includes("maintenance") || lower.includes("tune")) {
    return "Maintenance";
  }
  if (lower.includes("install")) return "Installation";
  return "HVAC Service";
}

function parseCustomerDetails(raw: string): {
  name: string;
  phone: string | null;
  email: string | null;
  zip: string | null;
  address: string;
} {
  const clean = sanitizeText(raw);
  const zipMatch = clean.match(/\b(\d{5})\b/);
  const emailMatch = clean.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = clean.match(/(\+?\d[\d\s\-().]{6,}\d)/);

  const zip = zipMatch ? zipMatch[1] : null;
  const email = emailMatch ? emailMatch[0].toLowerCase() : null;
  const phone = phoneMatch ? phoneMatch[1].trim() : null;

  let remainder = clean;
  if (emailMatch) remainder = remainder.replace(emailMatch[0], "");
  if (phoneMatch) remainder = remainder.replace(phoneMatch[0], "");

  const parts = remainder
    .split(/[\n,]+/)
    .map((p) =>
      p.replace(/^(name|address|city|zip|zipcode|phone)\s*:\s*/i, "").trim()
    )
    .filter(Boolean);

  let name = "Website Customer";
  let addressParts = parts;

  if (parts.length > 0 && !/\d/.test(parts[0]) && parts[0].length <= 50) {
    name = parts[0];
    addressParts = parts.slice(1);
  }

  const address = addressParts.join(", ").trim() || clean;

  return { name, phone, email, zip, address };
}

/**
 * Parses natural-language date/time (e.g. "tomorrow 10am", "2026-11-25 2:00 PM", "11/25 14:00")
 * in the business timezone and returns UTC DateTime.
 */
function parseAppointmentDateTime(
  input: string,
  timezone: string
): DateTime | null {
  const tz = timezone || "America/Chicago";
  const now = DateTime.now().setZone(tz);
  const lower = input.toLowerCase().trim();

  // 1. Parse time (default 10:00 AM if only a date is provided)
  let hour = 10;
  let minute = 0;

  const ampmMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  const h24Match = lower.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);

  if (ampmMatch) {
    let h = Number(ampmMatch[1]);
    const m = Number(ampmMatch[2] || "0");
    const period = ampmMatch[3];
    if (period === "pm" && h < 12) h += 12;
    if (period === "am" && h === 12) h = 0;
    hour = h;
    minute = m;
  } else if (h24Match) {
    hour = Number(h24Match[1]);
    minute = Number(h24Match[2]);
  } else if (lower.includes("morning")) {
    hour = 9;
  } else if (lower.includes("afternoon")) {
    hour = 14;
  } else if (lower.includes("evening")) {
    hour = 17;
  }

  // 2. Parse date
  let targetDay: DateTime | null = null;

  const isoMatch = lower.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  const slashMatch = lower.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}))?\b/);
  const monthNameMatch = lower.match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})\b/
  );
  const dayMonthMatch = lower.match(
    /\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/
  );

  if (isoMatch) {
    targetDay = DateTime.fromObject(
      {
        year: Number(isoMatch[1]),
        month: Number(isoMatch[2]),
        day: Number(isoMatch[3]),
      },
      { zone: tz }
    );
  } else if (slashMatch) {
    const year = slashMatch[3] ? Number(slashMatch[3]) : now.year;
    targetDay = DateTime.fromObject(
      { year, month: Number(slashMatch[1]), day: Number(slashMatch[2]) },
      { zone: tz }
    );
  } else if (monthNameMatch || dayMonthMatch) {
    const months: Record<string, number> = {
      jan: 1,
      feb: 2,
      mar: 3,
      apr: 4,
      may: 5,
      jun: 6,
      jul: 7,
      aug: 8,
      sep: 9,
      oct: 10,
      nov: 11,
      dec: 12,
    };
    const mStr = monthNameMatch ? monthNameMatch[1] : dayMonthMatch![2];
    const dNum = Number(
      monthNameMatch ? monthNameMatch[2] : dayMonthMatch![1]
    );
    targetDay = DateTime.fromObject(
      { year: now.year, month: months[mStr], day: dNum },
      { zone: tz }
    );
    if (targetDay.isValid && targetDay.endOf("day") < now) {
      targetDay = targetDay.plus({ years: 1 });
    }
  } else if (lower.includes("tomorrow")) {
    targetDay = now.plus({ days: 1 });
  } else if (lower.includes("today")) {
    targetDay = now;
  } else {
    const weekdays = [
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ];
    const matchedWd = weekdays.findIndex((w) => lower.includes(w));
    if (matchedWd !== -1) {
      const targetLuxonWd = matchedWd + 1; // 1=Mon .. 7=Sun
      let diff = (targetLuxonWd - now.weekday + 7) % 7;
      if (diff === 0) diff = 7;
      targetDay = now.plus({ days: diff });
    } else if (ampmMatch || h24Match) {
      // Only a time was given -> schedule for today if still ahead, else tomorrow
      targetDay = now;
    }
  }

  if (!targetDay || !targetDay.isValid) return null;

  let candidate = targetDay.set({ hour, minute, second: 0, millisecond: 0 });
  if (candidate <= now.plus({ minutes: 30 })) {
    candidate = candidate.plus({ days: 1 });
  }
  return candidate;
}

export async function runChatTurn(params: {
  business: typeof schema.businesses.$inferSelect;
  conversation: typeof schema.conversations.$inferSelect;
  userMessage: string;
}): Promise<{
  reply: string;
  booking?: {
    id: string;
    token: string;
    start_at: string;
    end_at: string;
  };
}> {
  const { business, conversation, userMessage } = params;
  const cleanMessage = sanitizeText(userMessage);

  const priorMessages = await db
    .select()
    .from(schema.messages)
    .where(eq(schema.messages.conversationId, conversation.id))
    .orderBy(asc(schema.messages.createdAt));

  await db.insert(schema.messages).values({
    conversationId: conversation.id,
    role: "user",
    content: cleanMessage,
  });

  const priorAssistantMsgs = priorMessages.filter((m) => m.role === "assistant");
  const lastAssistantMsg = priorAssistantMsgs[priorAssistantMsgs.length - 1];

  // Check if lead already exists and whether a booking already exists for it
  let existingLead: typeof schema.leads.$inferSelect | null = null;
  let existingBooking: typeof schema.bookings.$inferSelect | null = null;
  if (conversation.leadId) {
    const [leadRow] = await db
      .select()
      .from(schema.leads)
      .where(eq(schema.leads.id, conversation.leadId))
      .limit(1);
    existingLead = leadRow ?? null;

    if (existingLead) {
      const [bkRow] = await db
        .select()
        .from(schema.bookings)
        .where(eq(schema.bookings.leadId, existingLead.id))
        .limit(1);
      existingBooking = bkRow ?? null;
    }
  }

  // Case 4: Booking already confirmed for this conversation -> append follow-up note
  if (existingLead && existingBooking) {
    const updatedNotes = existingLead.notes
      ? `${existingLead.notes}\nCustomer follow-up: ${cleanMessage}`
      : `Customer follow-up: ${cleanMessage}`;
    await db
      .update(schema.leads)
      .set({ notes: updatedNotes })
      .where(eq(schema.leads.id, existingLead.id));

    const reply = `Thank you! We've added that note to your confirmed booking. Contact ${business.name} anytime at ${business.phone || business.email}.`;
    await db.insert(schema.messages).values({
      conversationId: conversation.id,
      role: "assistant",
      content: reply,
    });
    return { reply };
  }

  // Case 3: Lead saved, waiting for customer's appointment date -> parse date & create booking
  if (
    existingLead &&
    !existingBooking &&
    lastAssistantMsg?.content.includes(ASK_DATE_MARKER)
  ) {
    const tz = business.timezone || "America/Chicago";
    const parsedDt = parseAppointmentDateTime(cleanMessage, tz);

    if (!parsedDt) {
      const retryMsg =
        "I couldn't recognize that date. Please enter a preferred appointment date and time (for example: '2026-11-25 at 10:00 AM' or 'Tomorrow at 2 PM').";
      await db.insert(schema.messages).values({
        conversationId: conversation.id,
        role: "assistant",
        content: retryMsg,
      });
      return { reply: retryMsg };
    }

    const startUtc = parsedDt.toUTC().toJSDate();
    const endUtc = parsedDt.plus({ hours: 2 }).toUTC().toJSDate();
    const token = crypto.randomBytes(24).toString("hex");

    const bookingResult = await db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT id FROM businesses WHERE id = ${business.id} FOR UPDATE`
      );

      const rules = await tx
        .select()
        .from(schema.availabilityRules)
        .where(eq(schema.availabilityRules.businessId, business.id));
      const dow = parsedDt.weekday === 7 ? 0 : parsedDt.weekday;
      const rule = rules.find((r) => r.dayOfWeek === dow);
      const maxJobs = Math.max(1, rule?.maxParallelJobs ?? 1);

      const [blocks, conflicts] = await Promise.all([
        tx
          .select({ id: schema.blockedTimes.id })
          .from(schema.blockedTimes)
          .where(
            and(
              eq(schema.blockedTimes.businessId, business.id),
              lt(schema.blockedTimes.startAt, endUtc),
              gt(schema.blockedTimes.endAt, startUtc)
            )
          )
          .limit(1),
        tx
          .select({ id: schema.bookings.id })
          .from(schema.bookings)
          .where(
            and(
              eq(schema.bookings.businessId, business.id),
              ne(schema.bookings.status, "cancelled"),
              lt(schema.bookings.startAt, endUtc),
              gt(schema.bookings.endAt, startUtc)
            )
          ),
      ]);

      if (blocks.length > 0 || conflicts.length >= maxJobs) {
        return { conflict: true as const };
      }

      const [created] = await tx
        .insert(schema.bookings)
        .values({
          businessId: business.id,
          leadId: existingLead.id,
          startAt: startUtc,
          endAt: endUtc,
          status: "confirmed",
          confirmationToken: token,
        })
        .returning();

      await tx
        .update(schema.leads)
        .set({ stage: "booked" })
        .where(eq(schema.leads.id, existingLead.id));

      return { conflict: false as const, booking: created };
    });

    if (bookingResult.conflict) {
      const conflictMsg =
        "That time slot is already booked or unavailable. Please choose another date and time (for example: 'Tomorrow at 11:00 AM').";
      await db.insert(schema.messages).values({
        conversationId: conversation.id,
        role: "assistant",
        content: conflictMsg,
      });
      return { reply: conflictMsg };
    }

    const created = bookingResult.booking;
    const formattedWhen = `${parsedDt.toFormat("EEE, MMM d, yyyy")} at ${parsedDt.toFormat("h:mm a ZZZZ")}`;
    const businessAddress = [
      business.address,
      business.city,
      business.state,
      business.zip,
    ]
      .filter(Boolean)
      .join(", ");

    const reply = `Your booking is confirmed with ${business.name}!\n\nDate & Time: ${formattedWhen}\nPhone: ${business.phone || "N/A"}\nEmail: ${business.email || "N/A"}${businessAddress ? `\nLocation: ${businessAddress}` : ""}\n\nOur technician will contact you shortly.`;

    await db.insert(schema.messages).values({
      conversationId: conversation.id,
      role: "assistant",
      content: reply,
    });

    if (business.email) {
      const [cust] = await db
        .select()
        .from(schema.customers)
        .where(eq(schema.customers.id, existingLead.customerId))
        .limit(1);

      void sendNewBookingOwnerEmail({
        to: business.email,
        businessName: business.name,
        customerName: cust?.name || "Website Customer",
        customerPhone: cust?.phone || "Not provided",
        customerEmail: cust?.email || "Not provided",
        issueSummary: existingLead.issueSummary || "HVAC Service",
        urgency: existingLead.urgency,
        timezone: tz,
        startAtIso: created.startAt.toISOString(),
      });
    }

    return {
      reply,
      booking: {
        id: created.id,
        token: created.confirmationToken,
        start_at: created.startAt.toISOString(),
        end_at: created.endAt.toISOString(),
      },
    };
  }

  // Case 1: First message -> ask for customer details
  const alreadyAskedForDetails = Boolean(
    lastAssistantMsg?.content.includes("Don't worry, we will fix it!")
  );

  if (!alreadyAskedForDetails) {
    await db.insert(schema.messages).values({
      conversationId: conversation.id,
      role: "assistant",
      content: ASK_DETAILS_PROMPT,
    });
    return { reply: ASK_DETAILS_PROMPT };
  }

  // Case 2: Customer submitted their details -> save customer + lead, then ask for appointment date
  const priorUserMsgs = priorMessages.filter((m) => m.role === "user");
  const initialIssue =
    priorUserMsgs[priorUserMsgs.length - 1]?.content || cleanMessage;

  const parsed = parseCustomerDetails(cleanMessage);
  const combinedText = `${initialIssue} ${cleanMessage}`;
  const urgency = inferUrgency(combinedText);
  const serviceType = inferServiceType(initialIssue);

  const createdLead = await db.transaction(async (tx) => {
    const [customer] = await tx
      .insert(schema.customers)
      .values({
        businessId: business.id,
        name: parsed.name,
        phone: parsed.phone,
        email: parsed.email,
        address: parsed.address,
        zip: parsed.zip,
      })
      .returning();

    const [lead] = await tx
      .insert(schema.leads)
      .values({
        businessId: business.id,
        customerId: customer.id,
        stage: "new",
        serviceType,
        issueSummary: initialIssue,
        urgency,
        notes: `Submitted Address/Details: ${cleanMessage}`,
        source: "ai_chat",
      })
      .returning();

    await tx
      .update(schema.conversations)
      .set({ leadId: lead.id })
      .where(eq(schema.conversations.id, conversation.id));

    return lead;
  });

  if (urgency === "emergency" && business.email) {
    void sendEmergencyAlertEmail({
      to: business.email,
      businessName: business.name,
      reason: createdLead.issueSummary || initialIssue,
      sessionId: conversation.sessionId,
    });
  }

  // Fetch up to 3 upcoming available slots to show as suggestions
  const nowDate = new Date();
  const weekLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const openSlots = await getAvailableSlots(business.id, nowDate, weekLater).catch(
    () => []
  );
  const slotHints =
    openSlots.length > 0
      ? `\n\nNext available slots:\n${openSlots
          .slice(0, 3)
          .map((s) => `• ${s.label}`)
          .join("\n")}`
      : "";

  const reply = `Thank you! Your details have been saved. Please reply with your ${ASK_DATE_MARKER} (for example: "Tomorrow at 10:00 AM" or "2026-11-25 at 2:00 PM").${slotHints}`;

  await db.insert(schema.messages).values({
    conversationId: conversation.id,
    role: "assistant",
    content: reply,
  });

  return { reply };
}
