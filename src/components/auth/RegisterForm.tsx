"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleButton } from "./GoogleButton";
import { api, getErrorMessage } from "@/lib/api";

const registerSchema = z.object({
  businessName: z
    .string()
    .min(2, "Business name must be at least 2 characters")
    .max(80),
  logoUrl: z
    .string()
    .url("Please enter a valid logo URL")
    .optional()
    .or(z.literal("")),
  phone: z.string().min(7, "Please enter a valid contact number"),
  email: z.string().email("Please enter a valid email address"),
  city: z.string().min(2, "Please enter your city name"),
  zip: z.string().regex(/^\d{5}$/, "5-digit ZIP code required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [demoLoading, setDemoLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      businessName: "",
      logoUrl: "",
      phone: "",
      email: "",
      city: "",
      zip: "",
      password: "",
    },
  });

  const onSubmit = async (values: RegisterValues) => {
    try {
      await api.register({
        businessName: values.businessName,
        logoUrl: values.logoUrl || undefined,
        phone: values.phone,
        email: values.email,
        city: values.city,
        zip: values.zip,
        password: values.password,
      });
      const signInRes = await signIn("credentials", {
        email: values.email,
        password: values.password,
        redirect: false,
      });

      if (signInRes?.error) {
        toast.success("Account created! Please sign in.");
        router.push("/login");
        return;
      }

      toast.success("Welcome to HVACConnect!");
      window.location.assign("/dashboard");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      const res = await api.demoLogin();
      toast.success("Signed in with demo owner account");
      router.push(res.redirectTo || "/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <Button
        type="button"
        variant="outline"
        onClick={handleDemoLogin}
        disabled={demoLoading}
        className="h-11 w-full gap-2 rounded-xl border-amber-300 bg-amber-50/70 font-semibold text-amber-900 hover:bg-amber-100"
      >
        {demoLoading ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles className="size-4 text-amber-600" aria-hidden="true" />
        )}
        Continue with demo account
      </Button>

      <GoogleButton callbackUrl="/onboarding" />

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-border" />
        <span className="mx-3 shrink text-xs uppercase text-muted-foreground">
          or register with email
        </span>
        <div className="flex-grow border-t border-border" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="reg-business">Business Name</Label>
          <Input
            id="reg-business"
            type="text"
            placeholder="Lone Star Comfort HVAC"
            className="h-10 rounded-xl"
            {...register("businessName")}
          />
          {errors.businessName && (
            <p className="text-xs text-destructive">
              {errors.businessName.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-logo">Logo URL (optional)</Label>
          <Input
            id="reg-logo"
            type="url"
            placeholder="https://example.com/logo.png"
            className="h-10 rounded-xl"
            {...register("logoUrl")}
          />
          {errors.logoUrl && (
            <p className="text-xs text-destructive">
              {errors.logoUrl.message}
            </p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reg-phone">Contact Number</Label>
            <Input
              id="reg-phone"
              type="tel"
              placeholder="(512) 555-0199"
              className="h-10 rounded-xl"
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-xs text-destructive">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Work Email</Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="owner@lonestarhvac.com"
              className="h-10 rounded-xl"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="reg-city">City Name</Label>
            <Input
              id="reg-city"
              type="text"
              placeholder="Austin"
              className="h-10 rounded-xl"
              {...register("city")}
            />
            {errors.city && (
              <p className="text-xs text-destructive">{errors.city.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-zip">ZIP Code</Label>
            <Input
              id="reg-zip"
              type="text"
              maxLength={5}
              placeholder="78701"
              className="h-10 rounded-xl"
              {...register("zip")}
            />
            {errors.zip && (
              <p className="text-xs text-destructive">{errors.zip.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-password">Password</Label>
          <Input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className="h-10 rounded-xl"
            {...register("password")}
          />
          {errors.password && (
            <p className="text-xs text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-10 w-full rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              Creating account...
            </>
          ) : (
            "Create business account"
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
