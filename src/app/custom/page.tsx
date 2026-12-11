import type { Metadata } from "next";
import { getNavigation, getOccasions, getProfile } from "@/content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { OrderForm } from "@/app/order/order-form";

export const metadata: Metadata = { title: "Custom design · IntellAte" };

type SearchParams = Promise<{ occasion?: string }>;

export default async function CustomPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = getProfile();
  const params = await searchParams;
  const occasions = getOccasions();
  const defaultOccasion = occasions.some((o) => o.slug === params.occasion) ? params.occasion : "wedding";

  return (
    <>
      <SiteHeader profile={profile} navigation={getNavigation()} ctaHref="/invitations" ctaLabel="Browse designs" />
      <main id="main" className="content-page">
        <p className="eyebrow">Personalised edition</p>
        <h1 className="closing-title">Create something nobody else has</h1>
        <p className="closing-copy">
          Invitations, business events or a full website — tell us the idea, the feeling and the colours. A designer
          replies with a concept and a quote before anything is charged.
        </p>
        <p className="fine-print">
          Custom-built designs have no fixed price or extra fees: every one is quoted personally once we understand your brief, and nothing
          is charged until you approve the concept.
        </p>
        <OrderForm occasions={occasions} defaultOccasion={defaultOccasion} />
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
