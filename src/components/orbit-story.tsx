"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { CalendarDays, Check, Languages, MapPin, Play } from "lucide-react";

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

/* ------------------------------------------------------------ 01 · glance */

function Glance({ active }: { active: boolean }) {
  return (
    <div className={`og-glance${active ? " is-playing" : ""}`} aria-hidden="true">
      <div className="og-chat">
        <div className="og-bubble">
          <span className="og-file">
            <span className="og-file-icon">PDF</span>
            <span className="og-file-meta">
              <span className="og-file-name">invite_final_v3.pdf</span>
              <span className="og-file-size">2.4 MB · 1 page</span>
            </span>
          </span>
          <span className="og-seen">Seen ✓✓</span>
        </div>
        <div className="og-dust">
          {Array.from({ length: 22 }, (_, i) => (
            <span key={i} style={{ ["--i" as string]: i }} />
          ))}
        </div>
      </div>
      <p className="og-caption">
        Opened once. Pinched. Scrolled past.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------- 02 · film */

const FRAMES = [
  "/cards/noor-e-safar/opening-poster.jpg",
  "/cards/sitara/baraat-poster.jpg",
  "/cards/gulnar/opening-poster.jpg",
  "/cards/rang-mahal/mehndi-poster.jpg",
  "/cards/sehra/opening-poster.jpg",
  "/cards/shaam/waleema-poster.jpg",
  "/cards/noor-e-safar/baraat-poster.jpg",
  "/cards/northbeam-gala/opening-poster.jpg",
  "/cards/kangan/event-poster.jpg",
  "/cards/sitara/opening-poster.jpg",
];

function Film({ active }: { active: boolean }) {
  const strip = [...FRAMES, ...FRAMES];
  return (
    <div className={`og-film${active ? " is-playing" : ""}`} aria-hidden="true">
      <div className="og-strip">
        <div className="og-strip-track">
          {strip.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={src} alt="" loading="lazy" draggable={false} />
          ))}
        </div>
      </div>
      <span className="og-play">
        <span className="og-play-ring" />
        <Play size={20} fill="currentColor" />
      </span>
      <ul className="og-facts">
        <li>Opening film or live drawn scene</li>
        <li>An original score per design</li>
        <li>13 ways to reveal the date</li>
      </ul>
    </div>
  );
}

/* ----------------------------------------------------------- 03 · one link */

const SAMPLE_DATE = new Date("2027-03-06T19:30:00+05:00").getTime();

function Countdown({ active }: { active: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [active]);
  const left = Math.max(0, SAMPLE_DATE - (now ?? SAMPLE_DATE));
  const parts = [
    [Math.floor(left / 86_400_000), "days"],
    [Math.floor(left / 3_600_000) % 24, "hrs"],
    [Math.floor(left / 60_000) % 60, "min"],
    [Math.floor(left / 1000) % 60, "sec"],
  ] as const;
  return (
    <div className="og-count">
      {parts.map(([n, label]) => (
        <span key={label}>
          <b>{now === null ? "--" : String(n).padStart(2, "0")}</b>
          <small>{label}</small>
        </span>
      ))}
    </div>
  );
}

function OneLink({ active }: { active: boolean }) {
  return (
    <div className={`og-link${active ? " is-playing" : ""}`}>
      <div className="og-widget og-w-count" style={{ ["--d" as string]: 0 }}>
        <span className="og-w-label">Countdown · sample date</span>
        <Countdown active={active} />
      </div>
      <div className="og-widget" style={{ ["--d" as string]: 1 }}>
        <MapPin size={16} aria-hidden="true" />
        <span>Venue opens in Maps</span>
      </div>
      <div className="og-widget" style={{ ["--d" as string]: 2 }}>
        <CalendarDays size={16} aria-hidden="true" />
        <span>Add to Calendar</span>
      </div>
      <div className="og-widget og-w-rsvp" style={{ ["--d" as string]: 3 }}>
        <Check size={16} aria-hidden="true" />
        <span>RSVP in two taps</span>
      </div>
      <div className="og-widget og-w-lang" style={{ ["--d" as string]: 4 }}>
        <Languages size={16} aria-hidden="true" />
        <span className="og-lang">
          <span>English</span>
          <span lang="ur" dir="rtl">اردو</span>
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ 04 · yours */

const PROMPT = "A calm navy and silver nikah for Amal & Hadi, Lahore, after Jumu'ah";

function Yours({ active }: { active: boolean }) {
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (!active) return;
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setTyped(n);
      if (n >= PROMPT.length) window.clearInterval(id);
    }, 38);
    return () => window.clearInterval(id);
  }, [active]);
  const done = typed >= PROMPT.length;
  return (
    <div className={`og-yours${done ? " is-done" : ""}`}>
      <p className="og-prompt" aria-label={PROMPT}>
        <span aria-hidden="true">{PROMPT.slice(0, active ? typed : 0)}</span>
        <span className="og-caret" aria-hidden="true" />
      </p>
      <div className="og-result" aria-hidden={!done}>
        <span className="og-swatches">
          {["#0E1A33", "#24355C", "#C9CED8", "#F4F1EA"].map((c) => (
            <span key={c} style={{ background: c }} />
          ))}
        </span>
        <span className="og-names">Amal &amp; Hadi</span>
        <span className="og-meta">Nikah · Lahore · after Jumu&apos;ah</span>
      </div>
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
        lead="A flat image in a crowded chat is opened once, zoomed, and lost under the next message."
      >
        {(active) => <Glance active={active} />}
      </Chapter>
      <Chapter
        index={1}
        eyebrow="The idea"
        title={
          <>
            Ours open <em>like a film.</em>
          </>
        }
        lead="One tap on play: the opening footage rolls, the music begins, and the details rise into view."
      >
        {(active) => <Film active={active} />}
      </Chapter>
      <Chapter
        index={2}
        eyebrow="For every guest"
        title={
          <>
            Everything they need, <em>in one link.</em>
          </>
        }
        lead="Dates, venues, maps, calendar and RSVP live inside the card, in English and Urdu. Nothing to download."
      >
        {(active) => <OneLink active={active} />}
      </Chapter>
      <Chapter
        index={3}
        eyebrow="Made yours"
        title={
          <>
            Describe it. <em>We design it.</em>
          </>
        }
        lead="Start from any design, or tell us your day in a sentence. Your names, your colours, your music."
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
        {(active) => <Yours active={active} />}
      </Chapter>
    </>
  );
}
