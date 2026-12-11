import { cardConfigs } from "@/cards";
import { directionBySlug } from "./catalog";

/**
 * The media gallery: every film the studio has made for the collection, so a
 * visitor can put any of them on any page. Built from the card configs, so it
 * grows with the collection.
 */
export type LibraryClip = { id: string; label: string; design: string; video: string; poster: string };

const seen = new Set<string>();
export const mediaLibrary: LibraryClip[] = [];
for (const [slug, cfg] of Object.entries(cardConfigs)) {
  const title = directionBySlug(slug)?.title ?? slug;
  const add = (label: string, video?: string, poster?: string) => {
    if (!video || seen.has(video)) return;
    seen.add(video);
    mediaLibrary.push({ id: video, label: `${title} · ${label}`, design: slug, video, poster: poster ?? "" });
  };
  add("Opening", cfg.media.opening?.video, cfg.media.opening?.poster);
  cfg.events.forEach((e) => add(e.name.en, e.look.video, e.look.poster));
  add("Closing", cfg.media.closing?.video, cfg.media.closing?.poster);
}
export const clipById = (id: string) => mediaLibrary.find((c) => c.id === id);
