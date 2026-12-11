import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, MessageCircle, Wallet } from "lucide-react";
import { getDesign, getNavigation, getProfile } from "@/content";
import { DesignCover, PhoneFrame, paletteVars } from "@/components/store/primitives";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { IdeaGallery } from "./idea-gallery";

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
        <header className="cx-hero">
          <p className="eyebrow">Create your own</p>
          <h1 className="cx-hero-title">
            What are we <em>making?</em>
          </h1>
          <p className="cx-hero-lead">
            Shape an invitation yourself on a live phone, or brief our studio on something nobody else has. Every custom piece is quoted personally.
          </p>
          <ul className="cx-assurances">
            <li>
              <Wallet size={16} aria-hidden="true" /> Nothing is charged on this website
            </li>
            <li>
              <MessageCircle size={16} aria-hidden="true" /> A personal quote for every design
            </li>
            <li>
              <BadgeCheck size={16} aria-hidden="true" /> Finished by our designers
            </li>
          </ul>
        </header>
        <ol className="cx-chooser">
          {paths.map((p, i) => {
            const design = getDesign(p.design);
            return (
              <li key={p.href}>
                <Link href={p.href} className="cx-path" style={design ? paletteVars(design) : undefined}>
                  <span className="cx-path-stage" aria-hidden="true">
                    <span className="cx-path-num">0{i + 1}</span>
                    <PhoneFrame className="cx-path-phone">{design && <DesignCover design={design} />}</PhoneFrame>
                  </span>
                  <span className="cx-path-body">
                    <span className="cx-path-eyebrow">{p.eyebrow}</span>
                    <strong className="cx-path-title">{p.title}</strong>
                    <span className="cx-path-copy">{p.copy}</span>
                    <span className="cx-path-cta">
                      {p.cta}
                      <span className="cx-path-arrow">
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <IdeaGallery />
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
