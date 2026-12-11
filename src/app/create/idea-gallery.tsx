"use client";

import { useEffect, useRef } from "react";
import { PhoneFrame } from "@/components/store/primitives";

/**
 * "Ideas you can add": short silent loops of ideas built into real cards
 * (rendered in film/ by render-ideas.mjs). Each plays only while it is on screen,
 * and not at all for visitors who prefer reduced motion: they see the poster.
 */
export const IDEAS = [
  { file: "live-stream", title: "A live stream", copy: "Family abroad watch the nikah live, inside the card, and send their duas." },
  { file: "voice-note", title: "A voice note", copy: "Nani's blessing, a message from Abbu, a friend's toast. Guests hear it in their voice." },
  { file: "your-film", title: "Your own videos", copy: "Your pre-wedding film or a family video, playing right in the invitation." },
  { file: "photo-story", title: "A photo story", copy: "How you met, told in your own photos, one memory at a time." },
  { file: "your-song", title: "Your song", copy: "A song you recorded, or the one that's yours, playing as the card opens." },
  { file: "letter", title: "A letter", copy: "Words from your parents, written out on the card for every guest." },
  { file: "3d-world", title: "A 3D world", copy: "Walk through your venue, or a place that doesn't exist yet. Real or imagined." },
] as const;

function IdeaVideo({ file, title }: { file: string; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          if (v.preload !== "auto") v.preload = "auto";
          v.play().catch(() => {});
        } else v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      className="cx-idea-video"
      src={`/create/ideas/${file}.mp4`}
      poster={`/create/ideas/${file}.webp`}
      muted
      loop
      playsInline
      preload="none"
      aria-label={`${title}, shown inside an invitation`}
    />
  );
}

export function IdeaGallery() {
  return (
    <section className="cx-ideas" aria-labelledby="cx-ideas-title">
      <p className="eyebrow">Ideas you can add</p>
      <h2 id="cx-ideas-title" className="cx-ideas-title">
        If you can imagine it, <em>it can be in your card.</em>
      </h2>
      <p className="cx-ideas-lead">
        These are a start, not a menu. Tell us anything you dream up, existing or not, and our studio builds it in. Your photos, videos and voice notes are included.
      </p>
      <ul className="cx-ideas-row">
        {IDEAS.map((idea) => (
          <li key={idea.file} className="cx-idea">
            <PhoneFrame className="cx-idea-phone">
              <IdeaVideo file={idea.file} title={idea.title} />
            </PhoneFrame>
            <strong className="cx-idea-title">{idea.title}</strong>
            <span className="cx-idea-copy">{idea.copy}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
