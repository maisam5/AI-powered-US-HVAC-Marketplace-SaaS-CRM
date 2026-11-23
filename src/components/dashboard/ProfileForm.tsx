"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HVAC_SERVICES, US_TIMEZONES } from "@/lib/constants";
import type { BusinessDetail } from "@/types/api";
import { useUpdateOwnerBusiness } from "@/hooks/use-dashboard";

const profileSchema = z.object({
  name: z.string().min(2, "Business name is required"),
  description: z.string().max(1000).optional(),
  logo_url: z.string().url("Must be a valid URL").or(z.literal("")),
  phone: z.string().min(7, "Phone is required"),
  email: z.string().email("Valid email required"),
  address: z.string().min(3, "Address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().length(2, "2-letter state code"),
  zip: z.string().regex(/^\d{5}$/, "5-digit ZIP required"),
  timezone: z.string().min(2),
  services: z.array(z.string()).min(1, "Select at least one service"),
  service_zips_text: z.string(),
  is_24x7: z.boolean(),
  radius_miles: z.number().min(1).max(250),
});

type ProfileValues = z.infer<typeof profileSchema>;

interface ProfileFormProps {
  business: BusinessDetail;
}

export function ProfileForm({ business }: ProfileFormProps) {
  const updateBusiness = useUpdateOwnerBusiness();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: business.name,
      description: business.description ?? "",
      logo_url: business.logo_url ?? "",
      phone: business.phone,
      email: business.email,
      address: business.address,
      city: business.city,
      state: business.state,
      zip: business.zip,
      timezone: business.timezone || "America/New_York",
      services: business.services ?? [],
      service_zips_text: (business.service_zips ?? []).join(", "),
      is_24x7: business.is_24x7,
      radius_miles: business.radius_miles || 25,
    },
  });

  const onSubmit = async (values: ProfileValues) => {
    const serviceZips = values.service_zips_text
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{5}$/.test(s));

    await updateBusiness.mutateAsync({
      name: values.name,
      description: values.description || undefined,
      logo_url: values.logo_url || undefined,
      phone: values.phone,
      email: values.email,
      address: values.address,
      city: values.city,
      state: values.state.toUpperCase(),
      zip: values.zip,
      timezone: values.timezone,
      services: values.services,
      service_zips: serviceZips,
      is_24x7: values.is_24x7,
      radius_miles: values.radius_miles,
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pf-name">Business Name</Label>
          <Input id="pf-name" className="rounded-xl" {...register("name")} />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pf-logo">Logo URL (optional)</Label>
          <Input
            id="pf-logo"
            placeholder="https://..."
            className="rounded-xl"
            {...register("logo_url")}
          />
          {errors.logo_url && (
            <p className="text-xs text-destructive">
              {errors.logo_url.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pf-desc">Description</Label>
        <Textarea
          id="pf-desc"
          rows={3}
          placeholder="Tell homeowners about your team, certifications, and experience..."
          className="rounded-xl"
          {...register("description")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pf-phone">Phone</Label>
          <Input id="pf-phone" className="rounded-xl" {...register("phone")} />
          {errors.phone && (
            <p className="text-xs text-destructive">{errors.phone.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pf-email">Contact Email</Label>
          <Input
            id="pf-email"
            type="email"
            className="rounded-xl"
            {...register("email")}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="pf-address">Street Address</Label>
          <Input
            id="pf-address"
            className="rounded-xl"
            {...register("address")}
          />
          {errors.address && (
            <p className="text-xs text-destructive">{errors.address.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pf-city">City</Label>
          <Input id="pf-city" className="rounded-xl" {...register("city")} />
          {errors.city && (
            <p className="text-xs text-destructive">{errors.city.message}</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="pf-state">State</Label>
            <Input
              id="pf-state"
              maxLength={2}
              className="rounded-xl uppercase"
              {...register("state")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pf-zip">ZIP</Label>
            <Input
              id="pf-zip"
              maxLength={5}
              className="rounded-xl"
              {...register("zip")}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="pf-tz">Timezone</Label>
          <Controller
            control={control}
            name="timezone"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => v && field.onChange(v)}
              >
                <SelectTrigger id="pf-tz" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {US_TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pf-radius">Service Radius (miles)</Label>
          <Input
            id="pf-radius"
            type="number"
            min={1}
            max={250}
            className="rounded-xl"
            {...register("radius_miles", { valueAsNumber: true })}
          />
        </div>

        <div className="flex items-end">
          <div className="flex h-10 w-full items-center justify-between rounded-xl border border-border bg-background/60 px-3">
            <Label htmlFor="pf-24x7" className="cursor-pointer text-sm">
              24/7 Emergency
            </Label>
            <Controller
              control={control}
              name="is_24x7"
              render={({ field }) => (
                <Switch
                  id="pf-24x7"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Services Offered</Label>
        <Controller
          control={control}
          name="services"
          render={({ field }) => (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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

      <div className="space-y-1.5">
        <Label htmlFor="pf-zips">Service ZIP Codes (comma-separated)</Label>
        <Input
          id="pf-zips"
          placeholder="78701, 78702, 78703, 78704"
          className="rounded-xl font-mono text-sm"
          {...register("service_zips_text")}
        />
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={updateBusiness.isPending}
          className="gap-2 rounded-xl px-6 font-semibold"
        >
          {updateBusiness.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save Profile
        </Button>
      </div>
    </form>
  );
}
