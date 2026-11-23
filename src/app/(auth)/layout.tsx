import Link from "next/link";
import Image from "next/image";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-secondary/40 via-background to-background px-4 py-12">
      <Link
        href="/"
        className="mb-8 flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Image
          src="/logo.svg"
          alt="HVACConnect logo"
          width={36}
          height={36}
          className="size-9"
        />
        <span className="text-xl font-bold tracking-tight text-card-foreground">
          HVAC<span className="text-primary">Connect</span>
        </span>
      </Link>

      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-md sm:p-8">
        {children}
      </div>
    </div>
  );
}
