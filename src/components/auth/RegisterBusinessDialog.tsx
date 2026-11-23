"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleButton } from "./GoogleButton";
import { api, getErrorMessage } from "@/lib/api";

const registerBusinessSchema = z.object({
  businessName: z
    .string()
    .min(2, "Business name must be at least 2 characters")
    .max(80),
  logoUrl: z
    .string()
    .url("Please enter a valid image URL (https://...)")
    .optional()
    .or(z.literal("")),
  phone: z.string().min(7, "Please enter a valid contact number"),
  email: z.string().email("Please enter a valid email address"),
  city: z.string().min(2, "Please enter your city name"),
  zip: z.string().regex(/^\d{5}$/, "Please enter a valid 5-digit ZIP code"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterBusinessValues = z.infer<typeof registerBusinessSchema>;

interface RegisterBusinessDialogProps {
  trigger: React.ReactElement;
}

export function RegisterBusinessDialog({
  trigger,
}: RegisterBusinessDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RegisterBusinessValues>({
    resolver: zodResolver(registerBusinessSchema),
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

  const onSubmit = async (values: RegisterBusinessValues) => {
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

      setOpen(false);
      reset();

      if (signInRes?.error) {
        toast.success("Business registered! Please sign in.");
        router.push("/login");
        return;
      }

      toast.success("Business registered! Welcome to HVACConnect.");
      window.location.assign("/dashboard");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-2 text-primary">
            <div className="flex size-9 items-center justify-center rounded-xl bg-secondary">
              <Building2 className="size-5" aria-hidden="true" />
            </div>
            <DialogTitle className="text-xl font-bold text-card-foreground">
              Register Your Business
            </DialogTitle>
          </div>
          <DialogDescription>
            Enter your HVAC business details to create your marketplace profile
            and owner dashboard.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-4">
          <GoogleButton callbackUrl="/onboarding" />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-border" />
            <span className="mx-3 shrink text-xs uppercase text-muted-foreground">
              or register with business details
            </span>
            <div className="flex-grow border-t border-border" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="modal-biz-name">Business Name *</Label>
              <Input
                id="modal-biz-name"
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
              <Label htmlFor="modal-biz-logo">Logo URL (optional)</Label>
              <Input
                id="modal-biz-logo"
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
                <Label htmlFor="modal-biz-phone">Contact Number *</Label>
                <Input
                  id="modal-biz-phone"
                  type="tel"
                  placeholder="(512) 555-0199"
                  className="h-10 rounded-xl"
                  {...register("phone")}
                />
                {errors.phone && (
                  <p className="text-xs text-destructive">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="modal-biz-email">Email *</Label>
                <Input
                  id="modal-biz-email"
                  type="email"
                  placeholder="owner@lonestarhvac.com"
                  className="h-10 rounded-xl"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="modal-biz-city">City Name *</Label>
                <Input
                  id="modal-biz-city"
                  placeholder="Austin"
                  className="h-10 rounded-xl"
                  {...register("city")}
                />
                {errors.city && (
                  <p className="text-xs text-destructive">
                    {errors.city.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="modal-biz-zip">ZIP Code *</Label>
                <Input
                  id="modal-biz-zip"
                  maxLength={5}
                  placeholder="78701"
                  className="h-10 rounded-xl"
                  {...register("zip")}
                />
                {errors.zip && (
                  <p className="text-xs text-destructive">
                    {errors.zip.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="modal-biz-password">Account Password *</Label>
              <Input
                id="modal-biz-password"
                type="password"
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
              className="mt-2 h-11 w-full rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 font-semibold"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="mr-2 size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Registering business...
                </>
              ) : (
                "Register Business"
              )}
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
