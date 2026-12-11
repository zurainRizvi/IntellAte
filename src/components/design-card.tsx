"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Play, Sparkles } from "lucide-react";
import type { Design } from "@/content/schema";
import { DemoDialog } from "./store/demo-dialog";
import { DesignCover, PhoneFrame, Price, TierBadge, demoUrl, isExternal } from "./store/primitives";

/**
 * Collection tile: phone thumbnail (poster or code-drawn cover), tier, price,
 * Live demo + Choose design. External experiences never load an iframe in the
 * tile; their "Launch experience" button opens the demo dialog instead.
 */
export function DesignCard({ design }: { design: Design }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const src = demoUrl(design);
  const orderable = design.engine === "noor";
  const external = isExternal(design);
  const launchLabel = external ? "Launch experience" : "Live demo";

  return (
    <article className="sf-tile">
      <button
        type="button"
        className="sf-tile-thumb"
        onClick={() => src && setOpen(true)}
        disabled={!src}
        aria-label={src ? `${launchLabel}: ${design.title}` : `${design.title} demo coming soon`}
      >
        <PhoneFrame className="sf-phone-sm">
          <DesignCover design={design} />
        </PhoneFrame>
        {src ? (
          <span className={`sf-tile-play${external ? " is-external" : ""}`}>
            {external ? <Sparkles size={13} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />} {launchLabel}
          </span>
        ) : (
          <span className="sf-tile-play is-soon">Demo coming soon</span>
        )}
      </button>
      <div className="sf-tile-badges">
        <TierBadge tier={design.tier} quote={design.quote} />
        {design.isNew && <span className="sf-new">New</span>}
      </div>
      <p className="eyebrow">{design.eyebrow}</p>
      <h3 className="card-title">{design.title}</h3>
      <p className="card-summary">{design.summary}</p>
      <ul className="card-roles" aria-label="Events">
        {design.eventLabels.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <Price price={design.price} quote={design.quote} />
      <div className="sf-tile-actions">
        {orderable ? (
          <Link href={`/order/${design.slug}`} className="btn btn-primary">
            Choose design
          </Link>
        ) : src ? (
          <button type="button" className="btn btn-primary" onClick={() => setOpen(true)} aria-label={`Launch the ${design.title} experience`}>
            Launch
          </button>
        ) : (
          <Link href="/custom" className="btn btn-primary">
            Request a quote
          </Link>
        )}
        <Link href={`/invitations/${design.slug}`} className="btn btn-ghost">
          Details
        </Link>
      </div>
      {src && <DemoDialog open={open} onClose={close} title={design.title} src={src} slug={design.slug} orderable={orderable} />}
    </article>
  );
}
