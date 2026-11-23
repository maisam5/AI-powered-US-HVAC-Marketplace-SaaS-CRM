"use client";

import { useSession } from "next-auth/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { HVAC_SERVICES } from "@/lib/constants";
import { api, getErrorMessage } from "@/lib/api";

const onboardingSchema = z.object({
  businessName: z.string().min(2, "Business name is required"),
  phone: z.string().min(7, "Phone number is required"),
  address: z.string().min(4, "Street address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().length(2, "2-letter state code (e.g. TX)"),
  zip: z.string().regex(/^\d{5}$/, "5-digit ZIP code required"),
  services: z.array(z.string()).min(1, "Select at least one service"),
  is_24x7: z.boolean(),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

export function OnboardingForm() {
  const { update } = useSession();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      businessName: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zip: "",
      services: ["AC Repair", "Heating"],
      is_24x7: false,
    },
  });

  const onSubmit = async (values: OnboardingValues) => {
    try {
      const res = await api.completeOnboarding(values);
      await update({
        onboardingCompleted: true,
        businessId: res.businessId,
      });
      toast.success("Business profile created!");
      window.location.assign("/dashboard");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="ob-name">Business Name</Label>
        <Input
          id="ob-name"
          placeholder="Apex Air & Heating"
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
        <Label htmlFor="ob-phone">Business Phone</Label>
        <Input
          id="ob-phone"
          placeholder="(512) 555-0199"
          className="h-10 rounded-xl"
          {...register("phone")}
        />
        {errors.phone && (
          <p className="text-xs text-destructive">{errors.phone.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ob-address">Street Address</Label>
        <Input
          id="ob-address"
          placeholder="400 Congress Ave"
          className="h-10 rounded-xl"
          {...register("address")}
        />
        {errors.address && (
          <p className="text-xs text-destructive">{errors.address.message}</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5 col-span-1">
          <Label htmlFor="ob-city">City</Label>
          <Input
            id="ob-city"
            placeholder="Austin"
            className="h-10 rounded-xl"
            {...register("city")}
          />
          {errors.city && (
            <p className="text-xs text-destructive">{errors.city.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-state">State</Label>
          <Input
            id="ob-state"
            maxLength={2}
            placeholder="TX"
            className="h-10 rounded-xl uppercase"
            {...register("state")}
          />
          {errors.state && (
            <p className="text-xs text-destructive">{errors.state.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-zip">ZIP</Label>
          <Input
            id="ob-zip"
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

      <div className="space-y-2">
        <Label>Services Offered</Label>
        <Controller
          control={control}
          name="services"
          render={({ field }) => (
            <div className="grid grid-cols-2 gap-2">
              {HVAC_SERVICES.map((svc) => {
                const checked = field.value.includes(svc);
                return (
                  <label
                    key={svc}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-xs font-medium"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(isChecked) => {
                        if (isChecked) {
                          field.onChange([...field.value, svc]);
                        } else {
                          field.onChange(
                            field.value.filter((item) => item !== svc)
                          );
                        }
                      }}
                    />
                    <span>{svc}</span>
                  </label>
                );
              })}
            </div>
          )}
        />
        {errors.services && (
          <p className="text-xs text-destructive">{errors.services.message}</p>
        )}
      </div>

      <div className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2.5">
        <Label htmlFor="ob-24x7" className="text-sm font-medium cursor-pointer">
          Offer 24/7 Emergency Dispatch
        </Label>
        <Controller
          control={control}
          name="is_24x7"
          render={({ field }) => (
            <Switch
              id="ob-24x7"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full rounded-xl font-semibold"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            Saving business...
          </>
        ) : (
          "Complete setup & go to dashboard"
        )}
      </Button>
    </form>
  );
}
