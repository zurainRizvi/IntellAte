import Link from "next/link";
import { Check, Minus } from "lucide-react";
import type { Faq, Tier } from "@/content/schema";
import { Price, formatPKR } from "./primitives";

export function SectionHead({ id, eyebrow, title, lead }: { id: string; eyebrow: string; title: string; lead?: string }) {
  return (
    <header className="sf-head">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="sf-title">
        {title}
      </h2>
      {lead && <p className="sf-lead">{lead}</p>}
    </header>
  );
}

export function Comparison({ data }: { data: { columns: string[]; rows: { feature: string; values: (string | boolean)[] }[] } }) {
  const cell = (v: string | boolean) =>
    typeof v === "boolean" ? (
      v ? (
        <Check size={18} aria-label="Yes" />
      ) : (
        <Minus size={18} aria-label="No" />
      )
    ) : (
      v
    );
  return (
    <div className="sf-compare-wrap">
      <table className="sf-compare">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Feature</span>
            </th>
            {data.columns.map((c, i) => (
              <th key={c} scope="col" className={i === data.columns.length - 1 ? "is-us" : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.feature}>
              <th scope="row">{r.feature}</th>
              {r.values.map((v, i) => (
                <td key={i} className={i === r.values.length - 1 ? "is-us" : undefined}>
                  {cell(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const features = [
  { title: "Opens like a film", body: "One tap on play and the card begins: footage or a live drawn scene, its own original music, then the details rise into view." },
  { title: "Music that starts on open", body: "A gentle track begins the moment the card opens, with a mute button always in reach." },
  { title: "Live countdown", body: "Days, hours and minutes to your first event, ticking on every guest's phone." },
  { title: "Scratch to reveal", body: "Guests scratch a golden foil to uncover your date — the moment everyone screenshots." },
  { title: "English & Urdu", body: "One tap switches the whole card, right-to-left layout included." },
  { title: "Live RSVP tracking", body: "Guests tap attend or decline with names and headcount. Your private list shows who's coming, who's not, and your total guest count." },
  { title: "Maps & calendar", body: "Directions to every venue and an Add to Calendar button for each event." },
  { title: "Your own link", body: "One private link for WhatsApp, Instagram or SMS. Update it any time, it never changes." },
];

export function Features() {
  return (
    <ul className="sf-features">
      {features.map((f, i) => (
        <li key={f.title} className="sf-feature">
          <span className="sf-feature-n">{String(i + 1).padStart(2, "0")}</span>
          <h3>{f.title}</h3>
          <p>{f.body}</p>
        </li>
      ))}
    </ul>
  );
}

const imagine = [
  { tag: "Photos", title: "Your photo story", body: "Engagement shots, childhood pictures, the family album — as a gallery guests swipe through." },
  { tag: "Video", title: "Video moments", body: "A pre-wedding film, a message from abroad or a highlight reel, playing right inside the card." },
  { tag: "GIF", title: "GIFs & stickers", body: "A looping \u201cQubool hai!\u201d, dancing dholaks, your own inside jokes — animated." },
  { tag: "Audio", title: "Voice notes", body: "A dua from Nani, a welcome from the parents, or the song you walked in to." },
  { tag: "Story", title: "How it all began", body: "Your love story or the family's journey as a short timeline, chapter by chapter." },
  { tag: "Family", title: "Who's who", body: "Introduce both families so every guest knows the faces before they arrive." },
  { tag: "Live", title: "Live for those far away", body: "A stream link for relatives abroad, shown when the event begins." },
  { tag: "Yours", title: "Anything you imagine", body: "A quiz, a dress-code moodboard, a menu, a 3D world. Describe it, and our studio builds it in." },
];

/** What customers can add to a card: photos, video, GIFs, voice notes and more. */
export function Imagine() {
  return (
    <>
      <ul className="sf-features sf-imagine">
        {imagine.map((f) => (
          <li key={f.title} className="sf-feature">
            <span className="sf-imagine-tag">{f.tag}</span>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
          </li>
        ))}
      </ul>
      <p className="sf-imagine-cta">
        Included with every card: send us the files, or simply describe the idea. <Link href="/custom">Tell us what you imagine</Link>
      </p>
    </>
  );
}

export function Steps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="sf-steps">
      {steps.map((s, i) => (
        <li key={s.title} className="sf-step">
          <span className="sf-step-n">{i + 1}</span>
          <h3>{s.title}</h3>
          <p>{s.body}</p>
        </li>
      ))}
    </ol>
  );
}

export function Packages({ tiers, launchEnds }: { tiers: Tier[]; launchEnds: string }) {
  const ends = new Date(`${launchEnds}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const discounted = tiers.some((t) => t.price.launch < t.price.regular);
  return (
    <>
      <div className="sf-packages">
        {tiers.map((t) => (
          <article key={t.slug} className={`sf-package${t.popular ? " is-popular" : ""}`}>
            {t.popular && <p className="sf-package-flag">Most popular</p>}
            <h3 className="sf-package-name">{t.name}</h3>
            <p className="sf-package-promise">{t.promise}</p>
            <Price price={t.price} size="lg" />
            <ul className="sf-package-list">
              {t.includes.map((x) => (
                <li key={x}>
                  <Check size={15} aria-hidden="true" /> {x}
                </li>
              ))}
            </ul>
            <p className="sf-package-extra">Personalised Edition: +{formatPKR(t.personalisedExtra)}</p>
            <Link href={`/invitations?tier=${t.slug}`} className={`btn ${t.popular ? "btn-primary" : "btn-ghost"}`}>
              See {t.name} designs
            </Link>
          </article>
        ))}
      </div>
      <p className="fine-print sf-center">
        {discounted && <>Launch prices until {ends}. </>}One flat price per invitation, paid after we confirm. A <strong>Personalised Edition</strong> is a new
        design made from your brief instead of a template.
      </p>
      <p className="fine-print sf-center">
        Need a full business website? Websites are <strong>quoted per project</strong> —{" "}
        <Link href="/custom" className="text-link">
          tell us about yours
        </Link>
        .
      </p>
    </>
  );
}

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="sf-faq">
      {faqs.map((f) => (
        <details key={f.q} className="sf-faq-item">
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
