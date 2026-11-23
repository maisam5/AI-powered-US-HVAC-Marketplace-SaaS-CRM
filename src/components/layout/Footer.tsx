import Link from "next/link";
import Image from "next/image";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2">
              <Image
                src="/logo.svg"
                alt="HVACConnect logo"
                width={28}
                height={28}
                className="size-7"
              />
              <span className="text-base font-bold text-card-foreground">
                HVAC<span className="text-primary">Connect</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Connecting US homeowners with vetted heating and cooling pros,
              powered by instant AI scheduling.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-card-foreground">
              Homeowners
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/search" className="hover:text-primary">
                  Search HVAC Pros
                </Link>
              </li>
              <li>
                <Link
                  href="/search?service=AC+Repair"
                  className="hover:text-primary"
                >
                  AC Repair
                </Link>
              </li>
              <li>
                <Link
                  href="/search?service=Heating"
                  className="hover:text-primary"
                >
                  Heating &amp; Furnace
                </Link>
              </li>
              <li>
                <Link
                  href="/search?emergency=true"
                  className="hover:text-primary"
                >
                  24/7 Emergency Service
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-card-foreground">
              HVAC Businesses
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/register" className="hover:text-primary">
                  List Your Business
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-primary">
                  Owner Sign In
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-primary">
                  Owner CRM Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-card-foreground">
              Why HVACConnect
            </h3>
            <p className="mt-3 rounded-xl border border-border bg-background/80 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
              Licensed local HVAC professionals across the USA with instant AI
              scheduling and transparent service coverage.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; 2026 HVACConnect. All rights reserved.</p>
          <p>Trusted HVAC Marketplace &amp; CRM</p>
        </div>
      </div>
    </footer>
  );
}
