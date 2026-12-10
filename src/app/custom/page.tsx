import type { Metadata } from "next";
import { getNavigation, getOccasions, getProfile, getTiers } from "@/content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { formatPKR } from "@/components/store/primitives";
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
        <section className="sf-custom-prices" aria-labelledby="custom-prices-title">
          <h2 id="custom-prices-title" className="eyebrow">
            Personalised edition pricing
          </h2>
          <ul>
            {getTiers().map((t) => (
              <li key={t.slug}>
                <span className={`sf-tier sf-tier-${t.slug}`}>{t.name}</span>
                <strong>
                  {formatPKR(t.price.launch)} <small>+ {new Intl.NumberFormat("en-PK").format(t.personalisedExtra)}</small>
                </strong>
                <span>{t.promise}</span>
              </li>
            ))}
            <li>
              <span className="sf-tier">Website</span>
              <strong>Quote on request</strong>
              <span>Scoped to your business</span>
            </li>
          </ul>
          <p className="fine-print">Package price plus the Personalised Edition fee for a new design from your brief. Pay only after we confirm your concept.</p>
        </section>
        <OrderForm occasions={occasions} defaultOccasion={defaultOccasion} />
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
