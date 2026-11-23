import { Suspense } from "react";
import type { Metadata } from "next";
import { BusinessDetailClient } from "@/components/marketplace/BusinessDetailClient";
import { BusinessDetailSkeleton } from "@/components/shared/Skeletons";
import type { BusinessDetail } from "@/types/api";

async function fetchBusinessMeta(slug: string): Promise<BusinessDetail | null> {
  try {
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.AUTH_URL ||
      "https://ai-powered-hvac-marketplace-saas-cr.vercel.app";
    const res = await fetch(
      `${baseUrl}/api/businesses/${encodeURIComponent(slug)}`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) return null;
    return (await res.json()) as BusinessDetail;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const biz = await fetchBusinessMeta(slug);

  if (!biz) {
    const readable = slug
      .split("-")
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(" ");
    return {
      title: `${readable} — HVAC Services`,
      description: `Book HVAC repair, heating, and cooling services with ${readable} on HVACConnect.`,
    };
  }

  const title = `${biz.name} — ${biz.city}, ${biz.state}`;
  const description =
    biz.description ||
    `Book ${biz.services.slice(0, 3).join(", ")} with ${biz.name} in ${biz.city}, ${biz.state}. Instant AI scheduling.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: biz.logo_url ? [{ url: biz.logo_url }] : undefined,
    },
  };
}

async function BusinessPageInner({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <BusinessDetailClient slug={slug} />;
}

export default function BusinessPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<BusinessDetailSkeleton />}>
      <BusinessPageInner params={params} />
    </Suspense>
  );
}
