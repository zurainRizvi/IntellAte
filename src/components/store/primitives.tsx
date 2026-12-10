import type { CSSProperties, ReactNode } from "react";
import type { Design, Price as PriceT, TierSlug } from "@/content/schema";

export const formatPKR = (n: number) => `PKR ${new Intl.NumberFormat("en-PK").format(n)}`;

export function Price({ price, size = "md" }: { price?: PriceT; size?: "md" | "lg" }) {
  if (!price)
    return (
      <p className={`sf-price sf-price-${size}`}>
        <span className="sf-price-now">Quote on request</span>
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

const tierLabel: Record<TierSlug, string> = { essential: "Essential", classic: "Classic", signature: "Signature", premium: "Premium" };
export function TierBadge({ tier }: { tier: TierSlug }) {
  return <span className={`sf-tier sf-tier-${tier}`}>{tierLabel[tier]}</span>;
}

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
export function DesignCover({ design }: { design: Design }) {
  return (
    <div className="sf-cover" style={paletteVars(design)}>
      {design.poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={design.poster} alt="" className="sf-cover-img" loading="lazy" />
      ) : (
        <div className="sf-cover-art" aria-hidden="true">
          <span className="sf-cover-arch" />
          <span className="sf-cover-eyebrow">{design.eventLabels.join(" · ")}</span>
          <span className="sf-cover-title">{design.title}</span>
          <span className="sf-cover-rule" />
          <span className="sf-cover-opens">{design.opens}</span>
        </div>
      )}
    </div>
  );
}
