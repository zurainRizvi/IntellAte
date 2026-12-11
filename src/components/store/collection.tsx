"use client";

import { useMemo, useState } from "react";
import type { Category, CategorySlug, Design, TierSlug } from "@/content/schema";
import { DesignCard } from "../design-card";

const tiers: { slug: TierSlug | "all"; label: string }[] = [
  { slug: "all", label: "All prices" },
  { slug: "essential", label: "One event · 10k" },
  { slug: "classic", label: "Two events · 20k" },
  { slug: "signature", label: "Three events · 30k" },
  { slug: "premium", label: "Cinematic 3D · on quote" },
];

/** Filterable grid. Initial filter can come from `?category=`. */
export function Collection({
  designs,
  categories,
  initialCategory,
  initialTier,
}: {
  designs: Design[];
  categories: Category[];
  initialCategory?: CategorySlug;
  initialTier?: TierSlug;
}) {
  const [category, setCategory] = useState<CategorySlug | "all">(initialCategory ?? "all");
  const [tier, setTier] = useState<TierSlug | "all">(initialTier ?? "all");

  const shown = useMemo(
    () => designs.filter((d) => (category === "all" || d.category === category) && (tier === "all" || d.tier === tier)),
    [designs, category, tier],
  );
  const active = categories.find((c) => c.slug === category);

  return (
    <div className="sf-collection">
      <div className="sf-filters" role="group" aria-label="Filter by category">
        <button type="button" className="sf-chip" aria-pressed={category === "all"} onClick={() => setCategory("all")}>
          All <span>{designs.length}</span>
        </button>
        {categories.map((c) => (
          <button key={c.slug} type="button" className="sf-chip" aria-pressed={category === c.slug} onClick={() => setCategory(c.slug)}>
            {c.title} <span>{designs.filter((d) => d.category === c.slug).length}</span>
          </button>
        ))}
      </div>
      <div className="sf-filters sf-filters-sub" role="group" aria-label="Filter by tier">
        {tiers.map((t) => (
          <button key={t.slug} type="button" className="sf-chip sf-chip-sm" aria-pressed={tier === t.slug} onClick={() => setTier(t.slug)}>
            {t.label}
          </button>
        ))}
      </div>
      {active && <p className="sf-collection-blurb">{active.blurb}</p>}
      <p className="sr-only" aria-live="polite">
        {shown.length} designs shown
      </p>
      <div className="design-grid">
        {shown.map((d) => (
          <DesignCard key={d.slug} design={d} />
        ))}
      </div>
      {shown.length === 0 && <p className="sf-empty">No designs match these filters yet.</p>}
    </div>
  );
}
