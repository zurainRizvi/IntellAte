"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import type { Design } from "@/content/schema";
import { DemoDialog } from "./store/demo-dialog";
import { DesignCover, PhoneFrame, Price, TierBadge, demoUrl } from "./store/primitives";

/** Collection tile: phone thumbnail, tier, launch price, Live demo + Choose design. */
export function DesignCard({ design }: { design: Design }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const src = demoUrl(design);
  const orderable = design.engine === "noor";

  return (
    <article className="sf-tile">
      <button
        type="button"
        className="sf-tile-thumb"
        onClick={() => src && setOpen(true)}
        disabled={!src}
        aria-label={src ? `Open the ${design.title} live demo` : `${design.title} demo coming soon`}
      >
        <PhoneFrame className="sf-phone-sm">
          <DesignCover design={design} />
        </PhoneFrame>
        {src ? (
          <span className="sf-tile-play">
            <Play size={14} aria-hidden="true" /> Live demo
          </span>
        ) : (
          <span className="sf-tile-play is-soon">Demo coming soon</span>
        )}
      </button>
      <div className="sf-tile-badges">
        <TierBadge tier={design.tier} />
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
      <Price price={design.price} />
      <div className="sf-tile-actions">
        <Link href={orderable ? `/order/${design.slug}` : `/invitations/${design.slug}`} className="btn btn-primary">
          {orderable ? "Choose design" : "View project"}
        </Link>
        <Link href={`/invitations/${design.slug}`} className="btn btn-ghost">
          Details
        </Link>
      </div>
      {src && <DemoDialog open={open} onClose={close} title={design.title} src={src} slug={design.slug} orderable={orderable} />}
    </article>
  );
}
