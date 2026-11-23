import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth-helpers";
import { errorJson, handleApiError } from "@/lib/errors";
import { ANNUAL_PRICE_USD, getSubscriptionState } from "@/lib/subscription";
import { getStripe } from "@/lib/stripe";

export async function GET() {
  try {
    const { business } = await requireOwner();
    return NextResponse.json(getSubscriptionState(business));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { business, session } = await requireOwner();
    const stripe = getStripe();

    const origin =
      req.headers.get("origin") ||
      process.env.APP_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "https://ai-powered-hvac-marketplace-saas-cr.vercel.app";

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: business.email || session.user.email || undefined,
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: ANNUAL_PRICE_USD * 100, // $50.00
            recurring: {
              interval: "year",
            },
            product_data: {
              name: "HVACConnect Owner CRM — Annual Plan",
              description: `Annual dashboard & AI booking subscription for ${business.name}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        businessId: business.id,
      },
      subscription_data: {
        metadata: {
          businessId: business.id,
        },
      },
      success_url: `${origin}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/dashboard?checkout=cancelled`,
    });

    if (!checkoutSession.url) {
      return errorJson(
        "Unable to initialize Stripe Checkout session.",
        "STRIPE_SESSION_ERROR",
        500
      );
    }

    return NextResponse.json({ url: checkoutSession.url });
  } catch (err) {
    return handleApiError(err);
  }
}
