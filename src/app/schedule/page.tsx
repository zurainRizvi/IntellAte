import type { Metadata } from "next";
import Link from "next/link";
import { getNavigation, getProfile } from "@/content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SchedulePane } from "@/components/support/panes";

export const metadata: Metadata = {
  title: "Schedule a call · IntellAte",
  description: "Pick a time and a designer will call you to talk through your invitation, website or cinematic. Free, with no obligation.",
};

export default function SchedulePage() {
  return (
    <>
      <SiteHeader profile={getProfile()} navigation={getNavigation()} />
      <main id="main" className="support-page">
        <div className="support-intro">
          <p className="eyebrow">Schedule a call</p>
          <h1 className="closing-title">Talk it through with a designer</h1>
          <p className="closing-copy">
            Not sure which design suits your event, or planning something custom? Pick a time and we&apos;ll call you. It&apos;s free, and there&apos;s
            no obligation to order.
          </p>
          <ul className="support-points">
            <li>
              <b>About 15 minutes</b> on WhatsApp or a normal call, whichever you prefer.
            </li>
            <li>
              <b>We confirm first.</b> A designer messages you to confirm the time before calling.
            </li>
            <li>
              <b>Bring anything:</b> dates, colours, a screenshot you love, or just questions.
            </li>
          </ul>
          <p className="support-alt">
            Something not working? <Link href="/report">Report a problem</Link> · <Link href="/help">Help centre</Link>
          </p>
        </div>
        <SchedulePane />
      </main>
      <SiteFooter profile={getProfile()} />
    </>
  );
}
