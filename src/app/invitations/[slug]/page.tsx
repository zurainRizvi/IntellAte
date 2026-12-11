import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { renderSVG } from "uqr";
import { Check, Lock } from "lucide-react";
import { getDesign, getNavigation, getProfile, getTiers } from "@/content";
import { fieldsFor } from "@/engine/draft";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { DesignCover, PhoneFrame, Price, TierBadge, demoUrl, isExternal, isQuote, paletteVars } from "@/components/store/primitives";
import { ScaledFrame } from "@/components/store/scaled-frame";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const design = getDesign(slug);
  return { title: design ? `${design.title} · IntellAte` : "Design · IntellAte", description: design?.summary };
}

const groupLabel: Record<string, string> = {
  people: "Names",
  wording: "Wording",
  events: "Events & venues",
  look: "Look",
  experience: "Experience",
  rsvp: "RSVP & sharing",
};

export default async function DesignPage({ params }: { params: Params }) {
  const { slug } = await params;
  const design = getDesign(slug);
  if (!design) notFound();
  const profile = getProfile();
  const tier = getTiers().find((t) => t.slug === design.tier);
  const src = demoUrl(design);
  const orderable = design.engine === "noor";
  const studioBrief = design.category === "websites" ? "/create/website" : design.category === "cinematic" ? "/create/cinematic" : "/create";
  const external = isExternal(design) && Boolean(src?.startsWith("http"));

  // QR to open the full-screen demo on a phone (same host as this request).
  let qr: string | null = null;
  if (src) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? "http";
    const full = src.startsWith("http") ? src : `${proto}://${host}${src.replace("?embed=1", "")}`;
    qr = renderSVG(full, { border: 1, blackColor: "currentColor", whiteColor: "transparent" });
  }

  const groups = Object.entries(
    fieldsFor(design.editable, design.tier).reduce<Record<string, { label: string; locked: boolean }[]>>((acc, f) => {
      (acc[f.group] ??= []).push({ label: f.label, locked: f.locked });
      return acc;
    }, {}),
  );

  return (
    <>
      <SiteHeader
        profile={profile}
        navigation={getNavigation()}
        ctaHref={orderable ? `/order/${design.slug}` : studioBrief}
        ctaLabel={orderable ? "Make it yours" : "Start a project"}
      />
      <main id="main" className="content-page sf-page">
        <p className="sf-crumbs">
          <Link href="/invitations">Collection</Link> / <span>{design.title}</span>
        </p>
        <div className="sf-detail" style={paletteVars(design)}>
          <div className="sf-detail-phone">
            <PhoneFrame className="sf-phone-lg">
              {/* The cover sits under the live frame so the phone is never blank while it loads. */}
              <DesignCover design={design} />
              {src && <ScaledFrame title={`${design.title} live demo`} src={src} />}
            </PhoneFrame>
            {external && src && (
              <p className="sf-newtab">
                <a href={src} target="_blank" rel="noopener noreferrer" className="text-link">
                  Open in new tab ↗
                </a>
                <span>Best experienced full screen.</span>
              </p>
            )}
            {src && (
              <div className="sf-qr">
                <span className="sf-qr-code" dangerouslySetInnerHTML={{ __html: qr ?? "" }} />
                <span>
                  <strong>Open it on your phone</strong>
                  <br />
                  Scan to try the full-screen invitation the way your guests will.
                </span>
              </div>
            )}
          </div>

          <div className="sf-detail-copy">
            <div className="sf-tile-badges">
              <TierBadge tier={design.tier} quote={design.quote} />
              {design.isNew && <span className="sf-new">New</span>}
            </div>
            <p className="eyebrow">{design.eyebrow}</p>
            <h1 className="closing-title">{design.title}</h1>
            <p className="closing-copy">{design.summary}</p>
            <dl className="sf-facts">
              <div>
                <dt>Opens with</dt>
                <dd>{design.opens}</dd>
              </div>
              <div>
                <dt>Events</dt>
                <dd>{design.eventLabels.join(" · ")}</dd>
              </div>
            </dl>
            <ul className="sf-highlights">
              {design.highlights.map((h) => (
                <li key={h}>
                  <Check size={15} aria-hidden="true" /> {h}
                </li>
              ))}
            </ul>
            <Price price={design.price} quote={design.quote} size="lg" />
            {isQuote(design) && <p className="fine-print">Every website is scoped to your business — we reply with a fixed quote.</p>}
            <div className="hero-actions">
              {orderable ? (
                <>
                  <Link href={`/order/${design.slug}`} className="btn btn-primary">
                    Make it yours
                  </Link>
                  <Link href={`/create/card?from=${design.slug}`} className="btn btn-ghost">
                    Customise everything
                  </Link>
                </>
              ) : (
                <Link href={studioBrief} className="btn btn-primary">
                  {isQuote(design) ? "Request a quote" : "Start a project like this"}
                </Link>
              )}
              {src && !src.startsWith("http") && (
                <Link href={src.replace("?embed=1", "")} className="btn btn-ghost">
                  Open full screen
                </Link>
              )}
              {src?.startsWith("http") && (
                <a href={src} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                  Open in new tab ↗
                </a>
              )}
            </div>

            {groups.length > 0 && (
              <section className="sf-editable" aria-labelledby="editable-title">
                <h2 id="editable-title" className="sf-subtitle">
                  What you can change
                </h2>
                <div className="sf-editable-grid">
                  {groups.map(([g, fields]) => (
                    <div key={g}>
                      <h3>{groupLabel[g] ?? g}</h3>
                      <ul>
                        {fields.map((f) => (
                          <li key={f.label} className={f.locked ? "is-locked" : undefined}>
                            {f.locked && <Lock size={12} aria-label="Higher tier" />} {f.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                {tier && !isQuote(design) && (
                  <p className="fine-print">
                    Included with {tier.name}. Locked items unlock on a higher tier or a Personalised Edition.
                  </p>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
