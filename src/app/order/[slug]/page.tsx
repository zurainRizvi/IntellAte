import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCardConfig } from "@/cards";
import { getContactSettings, getDesign, getNavigation, getProfile, getTiers } from "@/content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { OrderStudio } from "../studio";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const design = getDesign(slug);
  return { title: design ? `Make ${design.title} yours · IntellAte` : "Order · IntellAte", robots: { index: false } };
}

export default async function OrderDesignPage({ params }: { params: Params }) {
  const { slug } = await params;
  const design = getDesign(slug);
  const base = getCardConfig(slug);
  if (!design || design.engine !== "noor" || !base) notFound();
  const profile = getProfile();
  const { whatsapp, email, pendingMessage } = getContactSettings();

  return (
    <>
      <SiteHeader profile={profile} navigation={getNavigation()} ctaHref="/invitations" ctaLabel="Collection" />
      <main id="main" className="content-page sf-page sf-page-wide">
        <p className="sf-crumbs">
          <Link href="/invitations">Collection</Link> / <Link href={`/invitations/${design.slug}`}>{design.title}</Link> / <span>Make it yours</span>
        </p>
        <h1 className="closing-title">Make {design.title} yours</h1>
        <p className="closing-copy">
          Type your details and watch the invitation change. Your draft is saved on this device — come back any time.
        </p>
        <OrderStudio design={design} base={base} tiers={getTiers()} contact={{ whatsapp, email, pendingMessage }} />
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
