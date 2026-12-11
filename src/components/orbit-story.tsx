"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";

/**
 * The orbit tells a short story in four chapters while the galaxy turns: why a
 * flat invitation gets a glance, how ours open, what the guest gets, and how a
 * visitor makes one theirs. The real previews follow right after the orbit.
 * Each chapter carries `data-card` so the journey timeline fades it in and out.
 */

function useChapterActive(ref: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Live scene: the journey timeline marks one chapter active at a time.
    // Static scene: every chapter is on the page, so a chapter is active while it is on screen.
    let onScreen = false;
    const read = () => {
      const live = document.documentElement.dataset.scene === "live";
      setActive(live ? el.getAttribute("data-active") === "true" : onScreen);
      setPlaying(live ? el.getAttribute("data-play") === "true" : onScreen);
    };
    const raf = requestAnimationFrame(read);
    const obs = new MutationObserver(read);
    obs.observe(el, { attributes: true, attributeFilter: ["data-active", "data-play"] });
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        read();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      io.disconnect();
    };
  }, [ref]);
  return { active, playing };
}

function Chapter({
  index,
  eyebrow,
  title,
  lead,
  children,
  footer,
}: {
  index: number;
  eyebrow: string;
  title: ReactNode;
  lead: ReactNode;
  children: (playing: boolean) => ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const { active, playing } = useChapterActive(ref);
  return (
    <article
      ref={ref}
      id={index === 0 ? "work" : undefined}
      className={`orbit-chapter${active ? " is-active" : ""}`}
      data-card={String(index)}
      tabIndex={-1}
      aria-labelledby={`orbit-title-${index}`}
    >
      <p className="orbit-eyebrow">
        <span className="orbit-count">{String(index + 1).padStart(2, "0")}</span>
        <span className="orbit-rule" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 id={`orbit-title-${index}`} className="orbit-title">
        {title}
      </h2>
      <p className="orbit-lead">{lead}</p>
      <div className="orbit-visual">{children(playing)}</div>
      {footer}
      <ol className="orbit-dots" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className={i === index ? "is-on" : ""} />
        ))}
      </ol>
    </article>
  );
}

/* ------------------------------------------------------- chapter films */

/**
 * True once the visitor scrolls, taps or presses a key. The films wait for it,
 * so a page that is only loading never spends bandwidth or CPU on video.
 */
function useEngaged() {
  const [engaged, setEngaged] = useState(false);
  useEffect(() => {
    if (engaged) return;
    const on = () => setEngaged(true);
    const events = ["scroll", "pointerdown", "keydown", "touchstart", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, on, { once: true, passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, on));
  }, [engaged]);
  return engaged;
}

/**
 * A short, muted, looping film per chapter (made in film/src/chapters). It only
 * loads once its chapter has been active and only plays while it is.
 */
function ChapterFilm({
  name,
  label,
  active,
  onTime,
}: {
  name: string;
  label: string;
  active: boolean;
  onTime?: (seconds: number) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [armed, setArmed] = useState(false);
  // The poster waits until the player is close to the screen, so it never competes with the first paint.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v || near) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px 0px" });
    io.observe(v);
    return () => io.disconnect();
  }, [near]);
  const engaged = useEngaged();
  useEffect(() => {
    if (active && engaged && !armed) {
      const id = window.setTimeout(() => setArmed(true), 0);
      return () => window.clearTimeout(id);
    }
  }, [active, engaged, armed]);
  useEffect(() => {
    const v = ref.current;
    if (!v || !armed) return;
    if (active && !document.hidden) {
      v.currentTime = 0;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
    const onVis = () => (document.hidden ? v.pause() : active && v.play().catch(() => {}));
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [active, armed]);
  return (
    <div className="orbit-film">
      <video
        ref={ref}
        src={armed ? `/orbit/${name}.mp4` : undefined}
        poster={near || armed ? `/orbit/${name}.webp` : undefined}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        aria-label={label}
        onTimeUpdate={onTime ? (e) => onTime(e.currentTarget.currentTime) : undefined}
      />
    </div>
  );
}

/** The cinematics reel cuts from Lantern Journey to the Office Tour here. */
const CINE_SPLIT_S = 250 / 30;

const CINE_COPY = [
  {
    title: (
      <>
        Not a card. <em>A living invitation.</em>
      </>
    ),
    lead: "Guests walk into the wedding in 3D: through the gates, into the courtyard, from Mehndi to the lanterns. Every card opens with footage and its own music.",
  },
  {
    title: (
      <>
        If you can imagine it, <em>we can virtualise it.</em>
      </>
    ),
    lead: "Offices, homes, venues and launches, built as worlds people can walk through. The same craft as our cards, for any business.",
  },
];

export function OrbitStory() {
  const [cine, setCine] = useState(0);
  return (
    <>
      <Chapter
        index={0}
        eyebrow="The problem"
        title={
          <>
            Most invitations get <em>a glance.</em>
          </>
        }
        lead="A PDF or a photo in a crowded chat is opened once, zoomed, and lost under the next message. Ours is one link."
      >
        {(active) => <ChapterFilm name="glance" active={active} label="A PDF and a photo invitation getting lost in a family chat, then an IntellAte link opening like a film." />}
      </Chapter>
      <Chapter
        index={1}
        eyebrow={cine === 0 ? "The idea" : "Beyond invitations"}
        title={
          <span className="orbit-stack">
            {CINE_COPY.map((c, i) => (
              <span key={i} className={i === cine ? "is-on" : undefined} aria-hidden={i !== cine}>
                {c.title}
              </span>
            ))}
          </span>
        }
        lead={
          <span className="orbit-stack" aria-live="polite">
            {CINE_COPY.map((c, i) => (
              <span key={i} className={i === cine ? "is-on" : undefined} aria-hidden={i !== cine}>
                {c.lead}
              </span>
            ))}
          </span>
        }
      >
        {(active) => <ChapterFilm name="cinematics" active={active} onTime={(t) => setCine(t >= CINE_SPLIT_S ? 1 : 0)} label="Highlights from Lantern Journey and the Office Tour, two 3D cinematic experiences." />}
      </Chapter>
      <Chapter
        index={2}
        eyebrow="For every guest"
        title={
          <>
            Everything they need, <em>in one link.</em>
          </>
        }
        lead="A live countdown, directions in one tap, a calendar entry and a reminder on the day. In English and Urdu, nothing to download."
      >
        {(active) => <ChapterFilm name="features" active={active} label="A guest sees the countdown, opens the venue in maps, saves it to the calendar and gets a reminder on the day." />}
      </Chapter>
      <Chapter
        index={3}
        eyebrow="Made yours"
        title={
          <>
            Make it yours. <em>Just send the link.</em>
          </>
        }
        lead="Edit any design or describe your day to our assistant. Add your photos, videos, GIFs or a voice note — anything you imagine. We deliver it live with a private RSVP list."
        footer={
          <div className="orbit-actions">
            <a href="#try" className="btn btn-primary">
              See them live
            </a>
            <Link href="/custom" className="btn btn-ghost">
              Create your own
            </Link>
          </div>
        }
      >
        {(active) => <ChapterFilm name="made-yours" active={active} label="Editing a design or describing one to the assistant, adding photos, a video, a GIF and a voice note, placing an order, and receiving a live link with a private RSVP list." />}
      </Chapter>
    </>
  );
}
