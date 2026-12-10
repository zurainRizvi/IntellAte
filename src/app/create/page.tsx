import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDesign, getNavigation, getProfile } from "@/content";
import { DesignCover, PhoneFrame } from "@/components/store/primitives";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Create your own · IntellAte",
  description: "Design your own digital invitation on a live phone preview, or brief us on a cinematic 3D invitation or a website.",
};

const paths = [
  {
    href: "/create/card",
    eyebrow: "Design it yourself",
    title: "Invitation card",
    copy: "Describe your event, then shape the words, colours, type, motion and music on a live phone. Send it for a quote when you love it.",
    cta: "Start designing",
    design: "mehr",
  },
  {
    href: "/create/cinematic",
    eyebrow: "Made by our studio",
    title: "Cinematic 3D",
    copy: "A world your guests walk through, like Lantern Journey. Tell us the story and the places, and we'll design it with you.",
    cta: "Brief the studio",
    design: "lantern-journey",
  },
  {
    href: "/create/website",
    eyebrow: "Made by our studio",
    title: "Website",
    copy: "A fast, beautiful site for your business, from classic to cinematic, like the Northbeam examples. Tell us what it should do.",
    cta: "Brief the studio",
    design: "northbeam-classic",
  },
];

export default function CreatePage() {
  const profile = getProfile();
  return (
    <>
      <SiteHeader profile={profile} navigation={getNavigation()} ctaHref="/invitations" ctaLabel="Browse designs" />
      <main id="main" className="content-page cx-chooser-page">
        <p className="eyebrow">Create your own</p>
        <h1 className="closing-title">What are we making?</h1>
        <p className="closing-copy">Custom designs are quoted personally. Nothing is charged on this website: send your design or brief and we&apos;ll get back to you.</p>
        <div className="cx-chooser">
          {paths.map((p) => {
            const design = getDesign(p.design);
            return (
              <Link key={p.href} href={p.href} className="cx-path">
                <span className="cx-path-art" aria-hidden="true">
                  <PhoneFrame className="sf-phone-sm">{design && <DesignCover design={design} />}</PhoneFrame>
                </span>
                <span className="cx-path-text">
                  <span className="eyebrow">{p.eyebrow}</span>
                  <strong>{p.title}</strong>
                  <span>{p.copy}</span>
                  <span className="cx-path-cta">
                    {p.cta} <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
