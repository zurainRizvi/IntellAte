import Link from "next/link";
import type { NavItem, Profile } from "@/content/schema";
import { ThemeToggle } from "./theme-toggle";
import { Logo } from "./brand/logo";

export function SiteHeader({
  profile,
  navigation,
  ctaHref = "/create",
  ctaLabel = "Create your own",
  animateLogo = false,
}: {
  profile: Profile;
  navigation: NavItem[];
  ctaHref?: string;
  ctaLabel?: string;
  /** Play the logo animation once (home page only). */
  animateLogo?: boolean;
}) {
  return (
    <header className="site-header">
      <Link href="/" className="wordmark" aria-label={`${profile.brand} — home`}>
        <Logo animate={animateLogo} />
      </Link>
      <nav aria-label="Primary" className="site-nav">
        <ul>
          {navigation.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <ThemeToggle />
      <Link href={ctaHref} className="btn btn-primary header-cta">
        {ctaLabel}
      </Link>
    </header>
  );
}
