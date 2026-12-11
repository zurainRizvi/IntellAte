import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy policy · IntellAte",
  description: "What IntellAte collects when you browse, chat with Noor or place an order, where it goes, and how to have it deleted.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy policy"
      updated="11 December 2026"
      summary={
        <p>
          In short: we only collect what you send us to make your invitation, we keep it in our own studio accounts, we never sell it, and you can ask us to
          delete it at any time.
        </p>
      }
    >
      <h2>Who we are</h2>
      <p>
        IntellAte is a design studio in Pakistan that makes digital invitations, cinematic experiences and websites. This policy covers intellate.vercel.app and the
        invitation links we deliver.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>When you order, brief us, request a call or report a problem:</strong> your name, email, phone or WhatsApp number, how you would like us to
          reply, your event details (names, dates, venues, timings) and any notes.
        </li>
        <li>
          <strong>Files you add</strong> in the card editor or a brief, such as photos, videos, GIFs, voice notes and documents. These stay on your own device
          while you work and are only uploaded when you press Send.
        </li>
        <li>
          <strong>Chats with Noor</strong>, our AI guide. Your questions are sent to an AI service to write the answer. The conversation is kept in your own
          browser for the current visit, not in an account.
        </li>
        <li>
          <strong>How you found us:</strong> if you arrive from one of our posts or ads, a small first-party cookie (<code>ia_src</code>) remembers the source
          for 30 days so we know which posts help. It is attached to any request you send.
        </li>
        <li>
          <strong>Visits:</strong> the Meta Pixel records page views so we can measure our Instagram and Facebook posts. Our host keeps short technical logs
          to keep the site running.
        </li>
        <li>
          <strong>RSVPs on your invitation:</strong> on the invitations we deliver, guests&apos; replies (name, attending or not, headcount and message) are kept for
          the host. On the sample designs on this site, RSVPs stay in the visitor&apos;s own browser and are never sent to us.
        </li>
      </ul>
      <p>We do not take card payments on this website and never ask for card or bank details here.</p>

      <h2>Where it goes</h2>
      <ul>
        <li>
          <strong>Our studio&apos;s Google account:</strong> requests arrive in our own Google Sheet and email, and uploaded files go to our own Google Drive.
        </li>
        <li>
          <strong>Vercel</strong> hosts the website.
        </li>
        <li>
          <strong>Groq and Cloudflare</strong> run the AI that answers Noor chats. We do not send chats to services that train on them.
        </li>
        <li>
          <strong>Meta</strong> receives Pixel page views, under Meta&apos;s own privacy policy.
        </li>
      </ul>
      <p>We never sell your information or share it with anyone else for their marketing.</p>

      <h2>Why we use it</h2>
      <p>
        To reply to you, design and deliver your invitation, run your RSVP list, fix problems you report, and understand which of our posts bring people to the
        site.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep order details and files for as long as we need them to make, deliver and support your invitation, and as part of our business records. You can
        ask us to delete them sooner, unless we still need them to finish your order.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>
          Ask us what we hold about you, to correct it, or to delete it, through our <Link href="/contact">contact page</Link>. We will reply within 14 days.
        </li>
        <li>Block or clear cookies in your browser settings. The site works without them.</li>
        <li>Limit Meta&apos;s ad tracking in your Facebook or Instagram ad preferences, or with a content blocker.</li>
      </ul>

      <h2>Children</h2>
      <p>This site is for adults planning events. We do not knowingly collect information from children.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we will update the date at the top of this page.</p>
    </LegalPage>
  );
}
