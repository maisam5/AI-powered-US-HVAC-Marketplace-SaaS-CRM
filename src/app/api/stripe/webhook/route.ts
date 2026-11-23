import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { db, schema } from "@/db";
import { errorJson } from "@/lib/errors";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");

  if (!webhookSecret || !sig) {
    return errorJson(
      "Missing Stripe webhook signature or secret.",
      "WEBHOOK_CONFIG_ERROR",
      400
    );
  }

  let event: Stripe.Event;
  try {
    const rawBody = await req.text();
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error("[STRIPE_WEBHOOK_VERIFY_ERROR]", err);
    return errorJson("Invalid Stripe webhook signature.", "INVALID_SIG", 400);
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const businessId = session.metadata?.businessId;
      if (businessId && session.payment_status === "paid") {
        await db
          .update(schema.businesses)
          .set({
            subscriptionStatus: "active",
            subscriptionEndsAt: new Date(
              Date.now() + 365 * 24 * 60 * 60 * 1000
            ),
          })
          .where(eq(schema.businesses.id, businessId));
      }
    } else if (event.type === "invoice.paid") {
      const invoice = event.data.object as Stripe.Invoice;
      const businessId = invoice.parent?.subscription_details?.metadata?.businessId;
      if (businessId) {
        await db
          .update(schema.businesses)
          .set({
            subscriptionStatus: "active",
            subscriptionEndsAt: new Date(
              Date.now() + 365 * 24 * 60 * 60 * 1000
            ),
          })
          .where(eq(schema.businesses.id, businessId));
      }
    } else if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Stripe.Subscription;
      const businessId = sub.metadata?.businessId;
      if (businessId) {
        await db
          .update(schema.businesses)
          .set({ subscriptionStatus: "expired" })
          .where(eq(schema.businesses.id, businessId));
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[STRIPE_WEBHOOK_HANDLE_ERROR]", err);
    return errorJson("Webhook processing failed.", "WEBHOOK_ERROR", 500);
  }
}
