import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCardConfig } from "@/cards";
import { NoorCard } from "@/engine/noor";
import { applyVariant } from "./variants";

/**
 * Dev route: renders any card config full-screen.
 *   /card-lab/<slug>                    full screen
 *   /card-lab/<slug>?embed=1            inside a phone-frame iframe (no site chrome)
 *   /card-lab/<slug>?variant=minimal    one event, no videos, lanterns motif
 */

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ embed?: string; variant?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Card lab · ${slug}`,
    robots: { index: false, follow: false, nocache: true },
  };
}

export default async function CardLabPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const base = getCardConfig(slug);
  if (!base) notFound();
  const config = applyVariant(base, query.variant);
  const embed = query.embed === "1";
  // Remount on variant change so session state (played intros, RSVP) starts fresh.
  return <NoorCard key={`${slug}:${query.variant ?? ""}`} config={config} embed={embed} />;
}
