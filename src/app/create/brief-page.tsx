import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getNavigation, getProfile } from "@/content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { BriefForm, type BriefField } from "./brief-form";

export function BriefPage({
  kind,
  eyebrow,
  title,
  copy,
  examples,
  fields,
  submitLabel,
}: {
  kind: "cinematic" | "website";
  eyebrow: string;
  title: string;
  copy: string;
  examples: { label: string; href: string }[];
  fields: BriefField[];
  submitLabel: string;
}) {
  const profile = getProfile();
  return (
    <>
      <SiteHeader profile={profile} navigation={getNavigation()} ctaHref="/create" ctaLabel="Create your own" />
      <main id="main" className="content-page cx-brief-page">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="closing-title">{title}</h1>
        <p className="closing-copy">{copy}</p>
        <p className="cx-examples">
          See examples:{" "}
          {examples.map((e, i) => (
            <span key={e.href}>
              {i > 0 && " · "}
              <a href={e.href} target="_blank" rel="noreferrer" className="text-link">
                {e.label} <ArrowUpRight size={12} aria-hidden="true" />
              </a>
            </span>
          ))}
          {" · "}
          <Link href="/create" className="text-link">
            Other options
          </Link>
        </p>
        <BriefForm kind={kind} fields={fields} submitLabel={submitLabel} />
      </main>
      <SiteFooter profile={profile} />
    </>
  );
}
