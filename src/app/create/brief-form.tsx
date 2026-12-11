"use client";

import { useActionState, useEffect, useState } from "react";
import { briefKey } from "@/editor/assistant/brief";
import { submitCreation, type CreateState } from "./actions";

export type BriefField =
  | { id: string; label: string; type: "text" | "date" | "textarea"; placeholder?: string; required?: boolean; hint?: string }
  | { id: string; label: string; type: "chips"; options: string[]; multi?: boolean; hint?: string };

/** A short brief for work the studio makes (cinematic 3D, websites). Ends in a quote request. */
export function BriefForm({ kind, fields, submitLabel }: { kind: "cinematic" | "website"; fields: BriefField[]; submitLabel: string }) {
  const [state, action, pending] = useActionState<CreateState, FormData>(submitCreation, null);
  const [values, setValues] = useState<Record<string, string | string[]>>({});
  const [fromChat, setFromChat] = useState(false);
  const set = (id: string, v: string | string[]) => setValues((s) => ({ ...s, [id]: v }));

  // Filled in by the assistant: pick it up once, keeping only fields and choices this form has.
  useEffect(() => {
    const raw = sessionStorage.getItem(briefKey(kind));
    if (!raw) return;
    sessionStorage.removeItem(briefKey(kind));
    let given: Record<string, unknown>;
    try {
      given = JSON.parse(raw);
    } catch {
      return;
    }
    const clean: Record<string, string | string[]> = {};
    for (const f of fields) {
      const v = given[f.id];
      if (f.type === "chips") {
        const ok = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === "string" && f.options.includes(x));
        if (ok.length) clean[f.id] = f.multi ? ok : ok[0];
      } else if (typeof v === "string" && v.trim()) clean[f.id] = v.slice(0, f.type === "textarea" ? 2000 : 200);
    }
    if (!Object.keys(clean).length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage only exists in the browser, after the first render
    setValues(clean);
    setFromChat(true);
  }, [kind, fields]);
  const brief = Object.fromEntries(Object.entries(values).filter(([, v]) => (Array.isArray(v) ? v.length : String(v).trim())));

  if (state?.ok) {
    return (
      <div className="cx-done cx-brief-done" role="status">
        <p className="eyebrow">Brief sent</p>
        <h2>Thank you. We&apos;ll be in touch soon.</h2>
        <p>
          Your reference is <strong>{state.id}</strong>. A designer will contact you to talk it through and send a quote. Nothing has been charged.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="cx-brief">
      {fromChat && (
        <p className="cx-hint cx-brief-prefilled" role="status">
          Filled in from your chat with the assistant. Check it, add what&apos;s missing, and send.
        </p>
      )}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="brief" value={JSON.stringify(brief)} />
      {fields.map((f) =>
        f.type === "chips" ? (
          <fieldset key={f.id} className="cx-group">
            <legend>{f.label}</legend>
            {f.hint && <p className="cx-hint">{f.hint}</p>}
            <div className="cx-chips">
              {f.options.map((o) => {
                const cur = values[f.id];
                const on = Array.isArray(cur) ? cur.includes(o) : cur === o;
                return (
                  <button
                    key={o}
                    type="button"
                    className="sf-chip sf-chip-sm"
                    aria-pressed={on}
                    onClick={() => {
                      if (f.multi) {
                        const list = Array.isArray(cur) ? cur : [];
                        set(f.id, on ? list.filter((x) => x !== o) : [...list, o]);
                      } else set(f.id, on ? "" : o);
                    }}
                  >
                    {o}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : (
          <label key={f.id} className="cx-field">
            <span className="cx-label">{f.label}</span>
            {f.type === "textarea" ? (
              <textarea rows={4} maxLength={2000} placeholder={f.placeholder} required={f.required} value={String(values[f.id] ?? "")} onChange={(e) => set(f.id, e.target.value)} />
            ) : (
              <input type={f.type} maxLength={200} placeholder={f.placeholder} required={f.required} value={String(values[f.id] ?? "")} onChange={(e) => set(f.id, e.target.value)} />
            )}
            {f.hint && <span className="cx-hint">{f.hint}</span>}
          </label>
        ),
      )}
      <fieldset className="cx-group">
        <legend>Where can we reach you?</legend>
        <p className="cx-hint">We contact you to talk it through and send a quote. Your details are only used for this request.</p>
        <label className="cx-field">
          <span className="cx-label">Your name</span>
          <input name="contactName" autoComplete="name" required maxLength={120} />
        </label>
        <label className="cx-field">
          <span className="cx-label">WhatsApp / phone</span>
          <input name="contactPhone" type="tel" autoComplete="tel" required maxLength={40} placeholder="03xx xxxxxxx" />
        </label>
        <label className="cx-field">
          <span className="cx-label">Email (optional)</span>
          <input name="contactEmail" type="email" autoComplete="email" maxLength={160} />
        </label>
        <div className="cx-field">
          <span className="cx-label">Best way to reach you</span>
          <div className="cx-seg" role="radiogroup">
            {[
              ["whatsapp", "WhatsApp"],
              ["call", "Call"],
              ["email", "Email"],
            ].map(([v, l]) => (
              <label key={v}>
                <input type="radio" name="preferredChannel" value={v} defaultChecked={v === "whatsapp"} />
                <span>{l}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="cx-field">
          <span className="cx-label">Anything else?</span>
          <textarea name="notes" rows={3} maxLength={4000} />
        </label>
        <label className="cx-hp" aria-hidden="true">
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </fieldset>
      {state && !state.ok && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn btn-primary cx-submit" disabled={pending}>
        {pending ? "Sending…" : submitLabel}
      </button>
      <p className="cx-hint">Quote on request. Nothing is charged on this website.</p>
    </form>
  );
}
