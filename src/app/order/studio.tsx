"use client";

import { useActionState, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Lock, RotateCcw } from "lucide-react";
import type { Design, Tier, TierSlug } from "@/content/schema";
import { concretePaths, diffSummary, fieldsFor, getPath, setPath } from "@/engine/draft";
import type { EditableField } from "@/engine/editable";
import { cardConfig, type CardConfig, type Text } from "@/engine/schema";
import { LIVE_MESSAGE } from "@/components/live-card";
import { DesignCover, PhoneFrame, formatPKR } from "@/components/store/primitives";
import { ScaledFrame } from "@/components/store/scaled-frame";
import { submitOrderRequest, type OrderActionState } from "./actions";

const tierOrder: TierSlug[] = ["essential", "classic", "signature", "premium"];
const groupTitle: Record<EditableField["group"], string> = {
  people: "Names",
  wording: "Wording",
  events: "Events & venues",
  look: "Look",
  experience: "Experience",
  rsvp: "RSVP & sharing",
};
/** Fields our designers handle from the notes instead of a form input. */
const viaNotes = new Set(["eventSchedule"]);

const weekday = (iso: string): Text => {
  const d = new Date(`${iso}T12:00:00`);
  return {
    en: d.toLocaleDateString("en-GB", { weekday: "long" }),
    ur: d.toLocaleDateString("ur-PK", { weekday: "long" }),
  };
};

type Props = {
  design: Design;
  base: CardConfig;
  tiers: Tier[];
  contact: { whatsapp: string | null; email: string | null; pendingMessage: string };
};

export function OrderStudio({ design, base, tiers, contact }: Props) {
  const storageKey = `intellate-draft:${design.slug}`;
  const available = tiers.filter((t) => tierOrder.indexOf(t.slug) >= tierOrder.indexOf(design.tier));
  const [tier, setTier] = useState<TierSlug>(design.tier);
  const [edition, setEdition] = useState<"template" | "personalised">("template");
  const [draft, setDraft] = useState<CardConfig>(base);
  const [restored, setRestored] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [state, formAction, pending] = useActionState<OrderActionState, FormData>(submitOrderRequest, null);

  // Restore a saved draft (validated) once on mount.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = cardConfig.safeParse(JSON.parse(saved));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from storage
        if (parsed.success && parsed.data.design === base.design) setDraft(parsed.data);
      }
    } catch {}
    setRestored(true);
  }, [storageKey, base.design]);

  useEffect(() => {
    if (!restored) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {}
  }, [draft, restored, storageKey]);

  // Push the draft into the phone (debounced) and whenever the phone (re)loads.
  const post = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({ type: LIVE_MESSAGE, config: draft }, window.location.origin);
  }, [draft]);
  useEffect(() => {
    const t = window.setTimeout(post, 250);
    return () => window.clearTimeout(t);
  }, [post]);
  useEffect(() => {
    const onReady = (e: MessageEvent) => {
      if (e.origin === window.location.origin && (e.data as { type?: string })?.type === `${LIVE_MESSAGE}:ready`) post();
    };
    window.addEventListener("message", onReady);
    return () => window.removeEventListener("message", onReady);
  }, [post]);

  const update = (path: string, value: unknown) =>
    setDraft((d) => {
      let next = setPath(d, path, value);
      const m = /^events\.(\d+)\.date$/.exec(path);
      if (m && typeof value === "string" && value) next = setPath(next, `events.${m[1]}.day`, weekday(value));
      return next;
    });

  const reset = () => {
    setDraft(base);
    try {
      localStorage.removeItem(storageKey);
    } catch {}
  };

  const fields = useMemo(() => fieldsFor(design.editable, tier), [design.editable, tier]);
  const groups = useMemo(() => {
    const g = new Map<EditableField["group"], typeof fields>();
    for (const f of fields) g.set(f.group, [...(g.get(f.group) ?? []), f]);
    return [...g.entries()];
  }, [fields]);

  const chosen = tiers.find((t) => t.slug === tier)!;
  // Quote-only designs never show a numeric total; we reply with a quote instead.
  const quote = design.quote || !design.price;
  const priceFor = (t: Tier) => (t.slug === design.tier ? (design.price?.launch ?? t.price.launch) : t.price.launch);
  const total = priceFor(chosen) + (edition === "personalised" ? chosen.personalisedExtra : 0);
  const changes = diffSummary(base, draft, design.editable);
  const names = [draft.people.primary.en, draft.people.secondary?.en].filter(Boolean).join(" & ");

  if (state?.ok) {
    const summary = [
      quote
        ? `Hi IntellAte! I'd like a quote for ${design.title}${edition === "personalised" ? " (Personalised Edition)" : ""}.`
        : `Hi IntellAte! I'd like to order ${design.title} (${chosen.name}${edition === "personalised" ? ", Personalised Edition" : ""}).`,
      `Reference: ${state.id}`,
      quote ? "Price: quote requested" : `Price: ${formatPKR(total)}`,
      `Names: ${names}`,
      `First event: ${draft.events[0]?.date ?? ""}`,
      ...changes.slice(0, 12).map((c) => `• ${c}`),
    ].join("\n");
    const wa = contact.whatsapp ? `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(summary)}` : null;
    const mail = contact.email ? `mailto:${contact.email}?subject=${encodeURIComponent(`Order ${state.id} · ${design.title}`)}&body=${encodeURIComponent(summary)}` : null;
    return (
      <section className="sf-done" aria-live="polite">
        <p className="eyebrow">Request received</p>
        <h1 className="closing-title">Thank you — your reference is {state.id}</h1>
        <p className="closing-copy">
          {quote
            ? "Send us your request and a designer will reply with a quote. Nothing has been charged."
            : "Send us your request so a designer can confirm details and payment. Nothing has been charged."}
        </p>
        <div className="hero-actions">
          {wa && (
            <a className="btn btn-primary" href={wa} target="_blank" rel="noopener noreferrer">
              Send on WhatsApp
            </a>
          )}
          {mail && (
            <a className="btn btn-ghost" href={mail}>
              Send by email
            </a>
          )}
        </div>
        {!wa && !mail && <p className="contact-pending">{contact.pendingMessage}</p>}
        <pre className="sf-summary">{summary}</pre>
        <Link href="/invitations" className="text-link">
          Back to the collection
        </Link>
      </section>
    );
  }

  return (
    <div className="sf-studio">
      <div className="sf-studio-phone">
        <div className="sf-studio-sticky">
          <PhoneFrame className="sf-phone-lg">
            <DesignCover design={design} />
            <ScaledFrame frameRef={frameRef} title={`${design.title} — your preview`} src={`/invitations/${design.slug}/preview?embed=1&live=1`} onLoad={post} />
          </PhoneFrame>
          <p className="sf-try-hint">Live preview — updates as you type.</p>
        </div>
      </div>

      <form action={formAction} className="sf-studio-form">
        <input type="hidden" name="source" value="design" />
        <input type="hidden" name="designSlug" value={design.slug} />
        <input type="hidden" name="tier" value={tier} />
        <input type="hidden" name="edition" value={edition} />
        <input type="hidden" name="occasion" value={design.occasions[0]} />
        <input type="hidden" name="eventCount" value={draft.events.length} />
        <input type="hidden" name="names" value={names || design.title} />
        <input type="hidden" name="eventDate" value={draft.events.map((e) => e.date).join(", ")} />
        <input type="hidden" name="style" value={design.title} />
        <input type="hidden" name="colors" value={draft.look.colors.gold} />
        <input type="hidden" name="cardDraft" value={JSON.stringify(changes).slice(0, 19000)} />

        <Step n={1} title="Choose your package">
          <div className="sf-tier-pick" role="radiogroup" aria-label="Package">
            {available.map((t) => (
              <label key={t.slug} className="sf-tier-option">
                <input type="radio" name="_tier" checked={tier === t.slug} onChange={() => setTier(t.slug)} />
                <span className="sf-tier-option-name">{t.name}</span>
                <span className="sf-tier-option-price">{quote ? "Quote on request" : formatPKR(priceFor(t))}</span>
                <span className="sf-tier-option-promise">{t.promise}</span>
              </label>
            ))}
          </div>
          <div className="sf-edition">
            <label className="radio-row">
              <input type="radio" name="_edition" checked={edition === "template"} onChange={() => setEdition("template")} />
              Template edition — this design with your details
            </label>
            <label className="radio-row">
              <input type="radio" name="_edition" checked={edition === "personalised"} onChange={() => setEdition("personalised")} />
              Personalised edition — a new look from your brief{quote ? "" : ` (+${formatPKR(chosen.personalisedExtra)})`}
            </label>
          </div>
        </Step>

        <Step
          n={2}
          title="Make it yours"
          aside={
            <button type="button" className="text-control" onClick={reset}>
              <RotateCcw size={13} aria-hidden="true" /> Reset to sample
            </button>
          }
        >
          {groups.map(([group, list]) => (
            <fieldset key={group} className="sf-group">
              <legend>{groupTitle[group]}</legend>
              {list.map((f) =>
                viaNotes.has(f.id) ? (
                  <p key={f.id} className="fine-print">
                    {f.label}: tell us your timings in the notes below and we&apos;ll set them for each event.
                  </p>
                ) : (
                  concretePaths(f, draft).map(({ path, label }) => (
                    <FieldInput key={path} field={f} path={path} label={label} draft={draft} base={base} onChange={update} />
                  ))
                ),
              )}
            </fieldset>
          ))}
        </Step>

        <Step n={3} title="Where should we reach you?">
          <div className="order-form sf-contact">
            <label className="field">
              <span>Your name</span>
              <input name="contactName" type="text" autoComplete="name" required />
            </label>
            <label className="field">
              <span>Email</span>
              <input name="contactEmail" type="email" autoComplete="email" required />
            </label>
            <label className="field">
              <span>Phone / WhatsApp</span>
              <input name="contactPhone" type="tel" autoComplete="tel" required />
            </label>
            <fieldset className="field">
              <legend>Preferred follow-up</legend>
              <label className="radio-row">
                <input type="radio" name="preferredChannel" value="whatsapp" defaultChecked /> WhatsApp
              </label>
              <label className="radio-row">
                <input type="radio" name="preferredChannel" value="email" /> Email
              </label>
            </fieldset>
            <label className="field">
              <span>Notes, timings, references</span>
              <textarea name="notes" rows={4} maxLength={4000} placeholder="Schedule for each event, anything you'd like changed, songs you love…" />
            </label>
          </div>
        </Step>

        <div className="sf-total">
          <div>
            <p className="eyebrow">{quote ? "Pricing" : "Your total"}</p>
            <p className="sf-total-amount">{quote ? "Quote on request" : formatPKR(total)}</p>
            <p className="fine-print">
              {changes.length} change{changes.length === 1 ? "" : "s"} from the sample · {quote ? "we reply with a quote" : "pay after we confirm"}
            </p>
          </div>
          {state && !state.ok && (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? "Sending…" : quote ? "Request a quote" : "Request this invitation"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Step({ n, title, aside, children }: { n: number; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="sf-step-block" aria-labelledby={`step-${n}`}>
      <header>
        <span className="sf-step-n">{n}</span>
        <h2 id={`step-${n}`} className="sf-subtitle">
          {title}
        </h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

function FieldInput({
  field,
  path,
  label,
  draft,
  base,
  onChange,
}: {
  field: EditableField & { locked: boolean };
  path: string;
  label: string;
  draft: CardConfig;
  base: CardConfig;
  onChange: (path: string, value: unknown) => void;
}) {
  const value = getPath(draft, path);
  const disabled = field.locked;
  const lock = disabled ? <Lock size={12} aria-label="Available on a higher tier" /> : null;
  const id = `f-${path.replace(/\./g, "-")}`;

  if (value === undefined && field.id === "secondaryName") return null;

  switch (field.type) {
    case "toggle": {
      const on = field.id === "music" ? Boolean(draft.media.music) : Boolean(value);
      const set = (next: boolean) => {
        if (field.id === "music") onChange("media.music", next ? base.media.music ?? undefined : undefined);
        else onChange(path, next);
      };
      if (field.id === "music" && !base.media.music) return null;
      return (
        <label className="sf-toggle">
          <input type="checkbox" checked={on} disabled={disabled} onChange={(e) => set(e.target.checked)} />
          <span>{label}</span> {lock}
        </label>
      );
    }
    case "select":
      return (
        <label className="field" htmlFor={id}>
          <span>
            {label} {lock}
          </span>
          <select id={id} value={String(value)} disabled={disabled} onChange={(e) => onChange(path, e.target.value)}>
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      );
    case "color":
      return (
        <label className="field sf-color" htmlFor={id}>
          <span>
            {label} {lock}
          </span>
          <input id={id} type="color" value={String(value)} disabled={disabled} onChange={(e) => onChange(path, e.target.value)} />
        </label>
      );
    case "number":
      return (
        <label className="field" htmlFor={id}>
          <span>
            {label} {lock}
          </span>
          <input id={id} type="number" min={1} max={20} value={Number(value)} disabled={disabled} onChange={(e) => onChange(path, Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
        </label>
      );
    case "date":
      return (
        <label className="field" htmlFor={id}>
          <span>
            {label} {lock}
          </span>
          <input id={id} type="date" value={String(value ?? "")} disabled={disabled} onChange={(e) => e.target.value && onChange(path, e.target.value)} />
        </label>
      );
    case "datetime": {
      const v = String(value ?? "");
      return (
        <label className="field" htmlFor={id}>
          <span>
            {label} {lock}
          </span>
          <input
            id={id}
            type="datetime-local"
            value={v.slice(0, 16)}
            disabled={disabled}
            onChange={(e) => e.target.value && onChange(path, `${e.target.value}:00${v.slice(19) || "+05:00"}`)}
          />
        </label>
      );
    }
    default: {
      const isText = value !== null && typeof value === "object";
      const t = (isText ? value : { en: String(value ?? "") }) as Text;
      const showUrdu = isText && field.bilingual && draft.locale.bilingual;
      const Tag = field.type === "longtext" ? "textarea" : "input";
      const set = (lang: "en" | "ur", v: string) => onChange(path, isText ? { ...t, [lang]: v } : v);
      return (
        <div className="field">
          <label htmlFor={id}>
            <span>
              {label} {lock}
            </span>
          </label>
          <Tag id={id} value={t.en} disabled={disabled} maxLength={field.id === "initials" ? 4 : 600} rows={field.type === "longtext" ? 3 : undefined} onChange={(e) => set("en", e.target.value)} />
          {showUrdu && (
            <Tag
              aria-label={`${label} (Urdu)`}
              dir="rtl"
              lang="ur"
              className="sf-urdu"
              value={t.ur ?? ""}
              placeholder="اردو"
              disabled={disabled}
              maxLength={600}
              rows={field.type === "longtext" ? 3 : undefined}
              onChange={(e) => set("ur", e.target.value)}
            />
          )}
        </div>
      );
    }
  }
}
