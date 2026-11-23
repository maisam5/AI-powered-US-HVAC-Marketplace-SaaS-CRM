import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth-helpers";
import { errorJson, handleApiError } from "@/lib/errors";
import { getStripe } from "@/lib/stripe";
import { getSubscriptionState } from "@/lib/subscription";

const verifySchema = z.object({
  sessionId: z.string().min(5),
});

export async function POST(req: NextRequest) {
  try {
    const { business } = await requireOwner();
    const body = await req.json();
    const { sessionId } = verifySchema.parse(body);

    const stripe = getStripe();
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);

    if (checkoutSession.metadata?.businessId !== business.id) {
      return errorJson(
        "Checkout session does not belong to this business.",
        "FORBIDDEN",
        403
      );
    }

    if (
      checkoutSession.payment_status !== "paid" &&
      checkoutSession.status !== "complete"
    ) {
      return errorJson(
        "Payment has not been completed yet.",
        "PAYMENT_INCOMPLETE",
        402
      );
    }

    const oneYearLater = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    const [updated] = await db
      .update(schema.businesses)
      .set({
        subscriptionStatus: "active",
        subscriptionEndsAt: oneYearLater,
      })
      .where(eq(schema.businesses.id, business.id))
      .returning();

    return NextResponse.json(getSubscriptionState(updated));
  } catch (err) {
    return handleApiError(err);
  }
}
