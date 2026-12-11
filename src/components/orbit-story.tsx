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
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setActive(el.getAttribute("data-active") === "true" || document.documentElement.dataset.scene !== "live");
    const raf = requestAnimationFrame(read);
    const obs = new MutationObserver(read);
    obs.observe(el, { attributes: true, attributeFilter: ["data-active"] });
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
    };
  }, [ref]);
  return active;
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
  lead: string;
  children: (active: boolean) => ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const active = useChapterActive(ref);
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
      <div className="orbit-visual">{children(active)}</div>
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
 * A short, muted, looping film per chapter (made in film/src/chapters). It only
 * loads once its chapter has been active and only plays while it is.
 */
function ChapterFilm({ name, label, active }: { name: string; label: string; active: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (active && !armed) {
      const id = window.setTimeout(() => setArmed(true), 0);
      return () => window.clearTimeout(id);
    }
  }, [active, armed]);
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
        poster={`/orbit/${name}.jpg`}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        aria-label={label}
      />
    </div>
  );
}

export function OrbitStory() {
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
        eyebrow="The idea"
        title={
          <>
            Cards that open like a film. <em>And full cinematics.</em>
          </>
        }
        lead="Every card opens with footage and its own music. We also build walk-through 3D worlds, for weddings and for businesses."
      >
        {(active) => <ChapterFilm name="cinematics" active={active} label="Highlights from Lantern Journey and the Office Tour, two 3D cinematic experiences." />}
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
        lead="Edit any design or describe your day to our assistant, then order. We deliver it live with a private RSVP list."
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
        {(active) => <ChapterFilm name="made-yours" active={active} label="Editing a design or describing one to the assistant, placing an order, and receiving a live link with a private RSVP list." />}
      </Chapter>
    </>
  );
}
