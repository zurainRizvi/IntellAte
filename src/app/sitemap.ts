import type { MetadataRoute } from "next";
import { getVisibleDesigns } from "@/content";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/invitations", "/custom", "/create", "/contact", "/help", "/schedule", "/privacy", "/terms"].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));
  const designs = getVisibleDesigns().map((d) => ({
    url: `${SITE_URL}/invitations/${d.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [...pages, ...designs];
}
