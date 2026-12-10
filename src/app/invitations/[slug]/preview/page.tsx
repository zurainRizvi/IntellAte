import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCardConfig } from "@/cards";
import { LiveCard } from "@/components/live-card";
import { getDesign } from "@/content";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ embed?: string; live?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const design = getDesign(slug);
  return {
    title: design ? `${design.title} · Live demo` : "Live demo",
    robots: { index: false, follow: false },
  };
}

/** The full invitation, as a guest would see it. `?embed=1` for phone frames, `?live=1` for the order studio. */
export default async function LivePreviewPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const design = getDesign(slug);
  if (!design || design.engine !== "noor") notFound();
  const config = getCardConfig(slug);
  if (!config) notFound();
  return <LiveCard initial={config} embed={query.embed === "1"} live={query.live === "1"} />;
}
