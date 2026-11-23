import Stripe from "stripe";
import { HttpError } from "./errors";

let cachedStripe: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new HttpError(
      "Stripe is not configured. Add STRIPE_SECRET_KEY to your environment.",
      "STRIPE_NOT_CONFIGURED",
      503
    );
  }
  if (!cachedStripe) {
    cachedStripe = new Stripe(key);
  }
  return cachedStripe;
}
