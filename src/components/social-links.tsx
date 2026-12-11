import type { Profile } from "@/content/schema";

const icons = {
  instagram: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" />
    </svg>
  ),
} as const;

const names = { instagram: "Instagram", facebook: "Facebook" } as const;

/** Round icon links to the studio's public social profiles. Renders nothing when none are set. */
export function SocialLinks({ social, className = "" }: { social: Profile["social"]; className?: string }) {
  const entries = (Object.keys(names) as (keyof typeof names)[]).filter((k) => social[k]);
  if (!entries.length) return null;
  return (
    <ul className={`social-links ${className}`} aria-label="IntellAte on social media">
      {entries.map((k) => (
        <li key={k}>
          <a href={social[k]} target="_blank" rel="noopener noreferrer" aria-label={`IntellAte on ${names[k]}`} title={names[k]}>
            {icons[k]}
          </a>
        </li>
      ))}
    </ul>
  );
}
