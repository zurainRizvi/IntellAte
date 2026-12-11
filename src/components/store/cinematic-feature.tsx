"use client";

import { useCallback, useState } from "react";
import { smallPoster } from "@/lib/poster";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { Design } from "@/content/schema";
import { DemoDialog } from "./demo-dialog";
import { Price, TierBadge, demoUrl, paletteVars } from "./primitives";

/**
 * A wide, film-format feature for a cinematic 3D experience. The live world
 * only loads when the visitor presses Launch (in the demo dialog), so the
 * section stays light and silent until asked.
 */
export function CinematicFeature({ design, index }: { design: Design; index: number }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const src = demoUrl(design);
  const launch = () => src && setOpen(true);

  return (
    <article className={`sf-cine${index % 2 ? " is-flipped" : ""}`} style={paletteVars(design)}>
      <button type="button" className="sf-cine-screen" onClick={launch} disabled={!src} aria-label={`Launch ${design.title}`}>
        {design.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={smallPoster(design.poster)} alt="" className="sf-cine-img" loading="lazy" decoding="async" />
        ) : (
          <span className="sf-cine-art" aria-hidden="true">
            <span className="sf-cine-sky" />
            <span className="sf-cine-horizon" />
            <span className="sf-cine-path" />
            <span className="sf-cine-lights" />
          </span>
        )}
        <span className="sf-cine-bars" aria-hidden="true" />
        <span className="sf-cine-title" aria-hidden="true">
          <span className="sf-cine-chapter">{String(index + 1).padStart(2, "0")} · Cinematic</span>
          {design.title}
        </span>
        <span className="sf-cine-play">
          <Sparkles size={15} aria-hidden="true" /> Launch experience
        </span>
      </button>
      <div className="sf-cine-copy">
        <div className="sf-tile-badges">
          <TierBadge tier={design.tier} />
          <span className="sf-new">Real-time 3D</span>
        </div>
        <p className="eyebrow">{design.eyebrow}</p>
        <h3 className="sf-cine-heading">{design.title}</h3>
        <p className="card-summary">{design.summary}</p>
        <ul className="card-roles" aria-label="Chapters">
          {design.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        <Price price={design.price} quote={design.quote} />
        <div className="sf-tile-actions">
          <button type="button" className="btn btn-primary" onClick={launch} disabled={!src}>
            Launch
          </button>
          <Link href={`/invitations/${design.slug}`} className="btn btn-ghost">
            Details
          </Link>
          <Link href="/custom" className="btn btn-ghost">
            Commission one
          </Link>
        </div>
      </div>
      {src && <DemoDialog open={open} onClose={close} title={design.title} src={src} slug={design.slug} orderable={false} />}
    </article>
  );
}
