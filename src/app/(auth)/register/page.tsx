import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "List Your Business",
  description: "Register your HVAC business on HVACConnect.",
};

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
          List your HVAC business
        </h1>
        <p className="text-sm text-muted-foreground">
          Start receiving AI-qualified leads and instant bookings.
        </p>
      </div>

      <RegisterForm />
    </div>
  );
}
