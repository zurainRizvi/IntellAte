import Link from "next/link";
import type { Profile } from "@/content/schema";

export function SiteFooter({ profile }: { profile: Profile }) {
  return (
    <footer className="site-footer">
      <p>
        {profile.brand} · {profile.tagline}
      </p>
      <p>
        <Link href="/invitations">Collection</Link> · <Link href="/create">Create your own</Link> · <Link href="/contact">Contact</Link>
      </p>
      <p>All names, venues and companies in our samples are fictional.</p>
    </footer>
  );
}
