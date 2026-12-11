"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import Link from "next/link";
import type { Design } from "@/content/schema";
import { Sparkles } from "lucide-react";
import { DemoDialog } from "./store/demo-dialog";
import { DesignCover, demoUrl, isExternal, Price, TierBadge } from "./store/primitives";
import { ScaledFrame } from "./store/scaled-frame";

type Props = {
  design: Design;
  index: number;
};

function useCardActive(ref: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(false);
  const [wasActive, setWasActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const read = () => {
      const on = el.getAttribute("data-active") === "true";
      setActive(on);
      if (on) setWasActive(true);
    };

    read();
    const obs = new MutationObserver(read);
    obs.observe(el, { attributes: true, attributeFilter: ["data-active"] });

    // Static / reduced-motion layout shows cards without the live scroll timeline.
    const raf = requestAnimationFrame(() => {
      if (document.documentElement.dataset.scene !== "live") {
        setWasActive(true);
        setActive(true);
      }
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && entry.intersectionRatio > 0.2) {
          setWasActive(true);
        }
      },
      { threshold: [0.2] },
    );
    io.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      io.disconnect();
    };
  }, [ref]);

  return { active, wasActive };
}

export function ShowcaseCard({ design, index }: Props) {
  const cardRef = useRef<HTMLElement>(null);
  const { active, wasActive } = useCardActive(cardRef);
  const [iframeReady, setIframeReady] = useState(false);
  const swatch = design.palette;
  const art = design.poster;
  const src = demoUrl(design);
  const external = isExternal(design);
  // External experiences (3D journeys, websites) only load when the visitor launches them.
  const loadLive = wasActive && Boolean(src) && !external;
  const orderable = design.engine === "noor";
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  const cssVars = {
    "--sc-bg": swatch.bg,
    "--sc-accent": swatch.accent,
    "--sc-ink": swatch.ink,
    "--sc-soft": swatch.soft,
  } as CSSProperties;

  return (
    <article
      ref={cardRef}
      id={index === 0 ? "work" : undefined}
      className={`showcase-card${active ? " is-active" : ""}`}
      data-card={String(index)}
      tabIndex={-1}
      aria-labelledby={`showcase-title-${design.slug}`}
      style={cssVars}
    >
      <div className="showcase-phone-wrap">
        <div className="showcase-phone">
          <div className="showcase-phone-bezel">
            <div className="showcase-phone-notch" />
            <div className="showcase-phone-screen">
              {!iframeReady && (
                <div className="showcase-phone-poster">
                  {art ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={art} alt="" className="showcase-phone-art" />
                  ) : (
                    <DesignCover design={design} />
                  )}
                  {external && src ? (
                    <button type="button" className="showcase-phone-launch" onClick={() => setOpen(true)}>
                      <Sparkles size={14} aria-hidden="true" /> Launch experience
                    </button>
                  ) : (
                    <div className="showcase-phone-veil">
                      <span className="showcase-phone-play" />
                    </div>
                  )}
                </div>
              )}
              {loadLive && src && (
                <ScaledFrame
                  title={`${design.title} preview`}
                  src={src}
                  className={`showcase-iframe${iframeReady ? " is-ready" : ""}`}
                  onLoad={() => setIframeReady(true)}
                />
              )}
            </div>
          </div>
        </div>
        <p className="showcase-phone-caption">{external && src ? "Opens the live experience" : src ? "Live preview" : "Preview coming soon"}</p>
      </div>

      <div className="showcase-copy">
        <TierBadge tier={design.tier} quote={design.quote} />
        <p className="eyebrow">
          {String(index + 1).padStart(2, "0")} / {design.eyebrow}
        </p>
        <h2 id={`showcase-title-${design.slug}`} className="showcase-title">
          {design.title}
        </h2>
        <p className="showcase-summary">{design.summary}</p>
        <ul className="card-roles" aria-label="Events">
          {design.eventLabels.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
        <Price price={design.price} quote={design.quote} />
        <div className="hero-actions showcase-actions">
          {external && src ? (
            <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
              Launch experience
            </button>
          ) : (
            <Link href={orderable ? `/order/${design.slug}` : `/invitations/${design.slug}`} className="btn btn-primary">
              {orderable ? "Make it yours" : "See the experience"}
            </Link>
          )}
          <Link href={`/invitations/${design.slug}`} className="btn btn-ghost">
            Details
          </Link>
        </div>
      </div>
      {external && src && <DemoDialog open={open} onClose={close} title={design.title} src={src} slug={design.slug} orderable={orderable} />}
    </article>
  );
}
