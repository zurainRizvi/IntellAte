import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms · IntellAte",
  description: "How ordering, payment, delivery and changes work for IntellAte invitations and websites.",
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of service"
      updated="11 December 2026"
      summary={
        <p>
          In short: nothing is charged on this website. We confirm every order personally, you pay a 50% advance to start, and your invitation link stays the
          same when details change.
        </p>
      }
    >
      <h2>Ordering</h2>
      <p>
        Sending an order, brief or quote request on this site is a request, not a purchase. We contact you to confirm the design, the details and the price. An
        order starts once you accept our confirmation and pay the advance.
      </p>

      <h2>Prices and payment</h2>
      <ul>
        <li>Package prices are shown in Pakistani rupees. Cinematic 3D, websites and custom-built designs are quoted personally after a short brief.</li>
        <li>A 50% advance starts the work. We share payment details privately after confirming your order; we never take payment on this website.</li>
        <li>The remaining balance is due before the final invitation link is handed over, unless your confirmation says otherwise.</li>
      </ul>

      <h2>Design, changes and delivery</h2>
      <ul>
        <li>Timings on this site, such as a first preview within 24–48 hours for template designs, are usual times, not guarantees.</li>
        <li>We include reasonable changes to wording, dates, venues and timings. Starting a new design direction after approval may be quoted separately.</li>
        <li>Your invitation link stays the same when details change, so you never need to resend it.</li>
      </ul>

      <h2>Cancellations and refunds</h2>
      <p>
        If you cancel before we start designing, we refund your advance in full. Once design work has started, the advance covers that work and is not
        refundable. If we cannot deliver what we confirmed, we refund what you have paid for the undelivered work.
      </p>

      <h2>Your content</h2>
      <p>
        You keep the rights to the names, photos, videos and other material you send us. By sending them, you confirm you are allowed to use them and let us use
        them to make your invitation. We will not use your photos or event details in our own marketing without your permission.
      </p>

      <h2>Our designs</h2>
      <p>
        The designs, animations, music and code we create remain ours. Your order gives you the right to use your invitation for your event and to share it as
        widely as you like.
      </p>

      <h2>Sample content</h2>
      <p>All names, venues, companies and events shown in our samples are fictional.</p>

      <h2>Availability</h2>
      <p>
        We work to keep the site and your invitation online and fast, but we cannot promise they will never be interrupted. We are not responsible for problems
        caused by guests&apos; devices, networks or messaging apps.
      </p>

      <h2>Questions</h2>
      <p>
        Reach us through the <Link href="/contact">contact page</Link>. These terms are governed by the laws of Pakistan. See also our{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>
    </LegalPage>
  );
}
