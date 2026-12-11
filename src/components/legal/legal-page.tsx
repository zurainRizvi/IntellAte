import type { ReactNode } from "react";
import { getNavigation, getProfile } from "@/content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/** Shared shell for the privacy policy and terms: readable measure, dated, with a short summary up top. */
export function LegalPage({ eyebrow, title, updated, summary, children }: { eyebrow: string; title: string; updated: string; summary: ReactNode; children: ReactNode }) {
  const profile = getProfile();
  return (
    <>
      <SiteHeader profile={profile} navigation={getNavigation()} ctaHref="/invitations" ctaLabel="Browse designs" />
      <main id="main" className="content-page legal-page">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="closing-title">{title}</h1>
        <p className="legal-updated">Last updated {updated}</p>
        <div className="legal-summary">{summary}</div>
        <div className="legal-body">{children}</div>
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
