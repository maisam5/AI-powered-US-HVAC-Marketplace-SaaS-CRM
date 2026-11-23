import { Mail, MapPin, Phone } from "lucide-react";
import type { BusinessDetail } from "@/types/api";
import { BusinessMap } from "./BusinessMap";

interface ContactCardProps {
  business: BusinessDetail;
}

export function ContactCard({ business }: ContactCardProps) {
  const fullAddress = `${business.address}, ${business.city}, ${business.state} ${business.zip}`;

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
      <h2 className="text-lg font-semibold text-card-foreground">
        Contact &amp; Location
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <a
            href={`tel:${business.phone}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-background/60 p-3 text-sm font-medium text-card-foreground transition-colors hover:border-primary/40 hover:bg-secondary/40"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
              <Phone className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="truncate font-semibold">{business.phone}</p>
            </div>
          </a>

          <a
            href={`mailto:${business.email}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-background/60 p-3 text-sm font-medium text-card-foreground transition-colors hover:border-primary/40 hover:bg-secondary/40"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
              <Mail className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="truncate font-semibold">{business.email}</p>
            </div>
          </a>

          <div className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3 text-sm">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
              <MapPin className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Address</p>
              <p className="font-medium text-card-foreground">{fullAddress}</p>
            </div>
          </div>
        </div>

        <div className="h-56 overflow-hidden rounded-xl border border-border sm:h-full sm:min-h-[210px]">
          <BusinessMap
            businesses={[business]}
            center={[business.lat, business.lng]}
            zoom={12}
            className="h-full w-full"
          />
        </div>
      </div>
    </div>
  );
}
