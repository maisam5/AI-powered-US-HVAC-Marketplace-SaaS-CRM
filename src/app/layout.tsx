import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HVACConnect — Trusted Local HVAC Pros & Instant AI Booking",
    template: "%s | HVACConnect",
  },
  description:
    "Find vetted local HVAC technicians across the USA. Compare ratings, check 24/7 emergency availability, and book service instantly with our AI scheduling assistant.",
  openGraph: {
    title: "HVACConnect — Trusted Local HVAC Pros & Instant AI Booking",
    description:
      "Find vetted local HVAC technicians across the USA and book appointments in seconds.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
