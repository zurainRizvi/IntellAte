import Link from "next/link";
import { getTiers } from "@/content";
import type { Profile } from "@/content/schema";
import { formatPKR } from "./store/primitives";

export function SiteFooter({ profile }: { profile: Profile }) {
  const from = Math.min(...getTiers().filter((t) => !t.quote).map((t) => t.price.launch));
  return (
    <footer className="site-footer">
      <p>
        {profile.brand} · {profile.tagline}
      </p>
      <p>
        <Link href="/invitations">Collection</Link> · <Link href="/#packages">Packages</Link> · <Link href="/custom">Custom</Link> · <Link href="/create">Create your own</Link> · <Link href="/contact">Contact</Link>
      </p>
      <p>
        <Link href="/help">Help & support</Link> · <Link href="/schedule">Schedule a call</Link> · <Link href="/report">Report a problem</Link>
      </p>
      <p>Invitations from {formatPKR(from)} · Websites on quote</p>
      <p>All names, venues and companies in our samples are fictional.</p>
    </footer>
  );
}
