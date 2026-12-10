import type { Metadata } from "next";
import { getCategories, getNavigation, getProfile, getVisibleDesigns } from "@/content";
import { categorySlug, tierSlug } from "@/content/schema";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Collection } from "@/components/store/collection";

export const metadata: Metadata = { title: "Collection · IntellAte" };

type SearchParams = Promise<{ category?: string; tier?: string }>;

export default async function InvitationsPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const profile = getProfile();
  const category = categorySlug.safeParse(query.category);
  const tier = tierSlug.safeParse(query.tier);
  const designs = getVisibleDesigns();

  return (
    <>
      <SiteHeader profile={profile} navigation={getNavigation()} />
      <main id="main" className="content-page sf-page">
        <p className="eyebrow">The collection</p>
        <h1 className="closing-title">Every design is live — open one</h1>
        <p className="closing-copy">
          Tap any phone to try the real invitation. When one feels right, choose it and make it yours in minutes.
        </p>
        <Collection
          key={`${query.category ?? ""}:${query.tier ?? ""}`}
          designs={designs}
          categories={getCategories()}
          initialCategory={category.success ? category.data : undefined}
          initialTier={tier.success ? tier.data : undefined}
        />
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
