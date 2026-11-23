import type { Metadata } from "next";
import { OnboardingForm } from "@/components/auth/OnboardingForm";

export const metadata: Metadata = {
  title: "Complete Business Setup",
  description: "Set up your HVACConnect business profile.",
};

export default function OnboardingPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
          Set up your business
        </h1>
        <p className="text-sm text-muted-foreground">
          Tell homeowners where you operate and which services you offer.
        </p>
      </div>

      <OnboardingForm />
    </div>
  );
}
