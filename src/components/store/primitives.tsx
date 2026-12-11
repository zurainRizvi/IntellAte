import { smallPoster } from "@/lib/poster";
import type { CSSProperties, ReactNode } from "react";
import type { Design, Price as PriceT, TierSlug } from "@/content/schema";

export const formatPKR = (n: number) => `PKR ${new Intl.NumberFormat("en-PK").format(n)}`;

/** A design's price, or "Quote on request" for quote-only work (websites). */
export function Price({ price, quote = false, size = "md" }: { price?: PriceT; quote?: boolean; size?: "md" | "lg" }) {
  if (quote || !price)
    return (
      <p className={`sf-price sf-price-${size}`}>
        <span className="sf-price-now sf-price-quote">Quote on request</span>
      </p>
    );
  const off = Math.round((1 - price.launch / price.regular) * 100);
  return (
    <p className={`sf-price sf-price-${size}`}>
      <span className="sf-price-now">{formatPKR(price.launch)}</span>
      {off > 0 && (
        <>
          <s className="sf-price-was" aria-label={`was ${formatPKR(price.regular)}`}>
            {formatPKR(price.regular)}
          </s>
          <span className="sf-price-off">−{off}%</span>
        </>
      )}
    </p>
  );
}

const tierLabel: Record<TierSlug, string> = { essential: "One event", classic: "Two events", signature: "Three events", premium: "Cinematic 3D" };
export function TierBadge({ tier, quote = false }: { tier: TierSlug; quote?: boolean }) {
  return <span className={`sf-tier sf-tier-${tier}`}>{quote ? "On quote" : tierLabel[tier]}</span>;
}

/** Designs hosted on their own deployment (3D journeys, websites). */
export const isExternal = (design: Design) => design.engine === "external" || design.engine === "website";

/** True when a design is priced per project instead of a fixed tier price. */
export const isQuote = (design: Design) => design.quote || !design.price;

/** Live-demo URL for a design, or null when there is nothing to show yet. */
export function demoUrl(design: Design): string | null {
  if (design.engine === "noor") return `/invitations/${design.slug}/preview?embed=1`;
  return design.liveUrl ?? null;
}

export function paletteVars(design: Design): CSSProperties {
  return {
    "--d-bg": design.palette.bg,
    "--d-accent": design.palette.accent,
    "--d-ink": design.palette.ink,
    "--d-soft": design.palette.soft,
  } as CSSProperties;
}

/** A phone mockup. Children fill the screen (an iframe or a poster). */
export function PhoneFrame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`sf-phone ${className}`}>
      <span className="sf-phone-island" aria-hidden="true" />
      <div className="sf-phone-screen">{children}</div>
    </div>
  );
}

/** Poster frame when the design has one, otherwise a code-drawn cover in its palette. */
export function DesignCover({ design, deferArt = false }: { design: Design; deferArt?: boolean }) {
  // deferArt: show only the palette until the caller says the frame is near the screen.
  if (deferArt && design.poster) return <div className="sf-cover" style={paletteVars(design)} />;
  return (
    <div className="sf-cover" style={paletteVars(design)}>
      {design.poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={smallPoster(design.poster)} alt="" className="sf-cover-img" loading="lazy" decoding="async" />
      ) : (
        <div className="sf-cover-art" aria-hidden="true">
          <span className="sf-cover-glow" />
          <span className="sf-cover-arch" />
          <span className="sf-cover-orn" />
          <span className="sf-cover-eyebrow">{design.eventLabels.join(" · ")}</span>
          <span className="sf-cover-title">{design.title}</span>
          <span className="sf-cover-rule" />
          <span className="sf-cover-opens">{design.opens}</span>
          <span className="sf-cover-tag">{design.engine === "website" ? "Live website" : isExternal(design) ? "Live experience" : "Animated scene"}</span>
        </div>
      )}
    </div>
  );
}
