import type { Metadata } from "next";
import Link from "next/link";
import { getDesign, getNavigation, getProfile } from "@/content";
import { pageName } from "@/lib/support/pages";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ReportPane } from "@/components/support/panes";

export const metadata: Metadata = {
  title: "Report a problem · IntellAte",
  description: "Something broken or looking wrong? Tell us and it goes straight to the studio.",
  robots: { index: false },
};

export default async function ReportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  // Where they came from (a path on this site only), so they don't have to type it.
  const raw = typeof q.from === "string" ? q.from : "";
  const from = /^\/(?!\/)[\w\-./?=&%]{0,190}$/.test(raw) ? raw : "";
  const place = from ? pageName(from, (slug) => getDesign(slug)?.title) : "";
  return (
    <>
      <SiteHeader profile={getProfile()} navigation={getNavigation()} />
      <main id="main" className="support-page">
        <div className="support-intro">
          <p className="eyebrow">Report a problem</p>
          <h1 className="closing-title">Something not right? Tell us.</h1>
          <p className="closing-copy">
            A page that won&apos;t load, a card that looks off, a price that doesn&apos;t add up: every report goes straight to the studio, and we read
            each one.
          </p>
          <ul className="support-points">
            <li>
              <b>Takes a minute.</b> Three short steps, and screenshots are optional.
            </li>
            <li>
              <b>Nothing is lost.</b> If your connection drops, what you typed is kept.
            </li>
            <li>
              <b>Want an update?</b> Leave an email or WhatsApp and we&apos;ll tell you when it&apos;s fixed.
            </li>
          </ul>
          <p className="support-alt">
            Rather talk? <Link href="/schedule">Schedule a call</Link> · <Link href="/help">Help centre</Link>
          </p>
        </div>
        <ReportPane from={from} place={place} />
      </main>
      <SiteFooter profile={getProfile()} />
    </>
  );
}
