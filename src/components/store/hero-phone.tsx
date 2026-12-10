"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Design } from "@/content/schema";
import { PhoneFrame, Price, TierBadge, paletteVars } from "./primitives";

/**
 * A real, running invitation in a phone. Guests can tap through it; the
 * chips switch designs. It only loads once scrolled near.
 */
export function HeroPhone({ designs }: { designs: Design[] }) {
  const [index, setIndex] = useState(0);
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const design = designs[index];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setNear(true), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!design) return null;
  const src = `/invitations/${design.slug}/preview?embed=1`;

  return (
    <div ref={ref} className="sf-try" style={paletteVars(design)}>
      <div className="sf-try-phone">
        <PhoneFrame className="sf-phone-lg">
          {loaded !== design.slug && (
            // eslint-disable-next-line @next/next/no-img-element
            design.poster ? <img src={design.poster} alt="" className="sf-cover-img" /> : <div className="sf-cover" />
          )}
          {near && (
            <iframe
              key={design.slug}
              title={`${design.title}, running live`}
              src={src}
              className={`sf-try-iframe${loaded === design.slug ? " is-ready" : ""}`}
              onLoad={() => setLoaded(design.slug)}
              allow="autoplay"
            />
          )}
        </PhoneFrame>
        <p className="sf-try-hint">This is the real invitation — tap it.</p>
      </div>
      <div className="sf-try-copy">
        <div className="sf-filters" role="tablist" aria-label="Designs">
          {designs.map((d, i) => (
            <button key={d.slug} type="button" role="tab" aria-selected={i === index} className="sf-chip sf-chip-sm" onClick={() => setIndex(i)}>
              {d.title}
            </button>
          ))}
        </div>
        <p className="eyebrow">{design.eyebrow}</p>
        <h3 className="sf-try-title">{design.title}</h3>
        <p className="sf-lead">{design.summary}</p>
        <p className="sf-try-opens">
          Opens with: <strong>{design.opens}</strong>
        </p>
        <div className="sf-tile-badges">
          <TierBadge tier={design.tier} />
        </div>
        <Price price={design.price} size="lg" />
        <div className="hero-actions">
          <Link href={`/order/${design.slug}`} className="btn btn-primary">
            Make it yours
          </Link>
          <Link href={`/invitations/${design.slug}`} className="btn btn-ghost">
            Details
          </Link>
        </div>
      </div>
    </div>
  );
}
