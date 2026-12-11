import type { Metadata } from "next";
import Link from "next/link";
import { getFaqs, getNavigation, getProfile } from "@/content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AskNoorButton } from "@/components/support/panes";

export const metadata: Metadata = {
  title: "Help & support · IntellAte",
  description: "Answers to common questions, a call with a designer, or a quick way to report a problem.",
};

const ARROW = <span aria-hidden="true">→</span>;

export default function HelpPage() {
  return (
    <>
      <SiteHeader profile={getProfile()} navigation={getNavigation()} />
      <main id="main" className="help-page">
        <header className="help-hero">
          <p className="eyebrow">Help & support</p>
          <h1 className="closing-title">How can we help?</h1>
          <p className="closing-copy">Get an instant answer from Noor, talk to a designer, or tell us about a problem.</p>
        </header>

        <div className="help-tiles">
          <AskNoorButton className="help-tile">
            <span className="help-tile-kicker">Instant</span>
            <strong>Ask Noor</strong>
            <span>Our guide answers questions about designs, packages and timing, any time. {ARROW}</span>
          </AskNoorButton>
          <Link href="/schedule" className="help-tile">
            <span className="help-tile-kicker">Free · no obligation</span>
            <strong>Schedule a call</strong>
            <span>Pick a time and a designer will call you on WhatsApp or phone. {ARROW}</span>
          </Link>
          <Link href="/report" className="help-tile">
            <span className="help-tile-kicker">Goes straight to the studio</span>
            <strong>Report a problem</strong>
            <span>Something broken, slow or looking wrong? Tell us in a minute. {ARROW}</span>
          </Link>
        </div>

        <section className="help-faq" aria-labelledby="help-faq-title">
          <h2 id="help-faq-title">Common questions</h2>
          {getFaqs().map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>

        <p className="support-alt">
          Still stuck? <Link href="/contact">Send the studio a message</Link>.
        </p>
      </main>
      <SiteFooter profile={getProfile()} />
    </>
  );
}
