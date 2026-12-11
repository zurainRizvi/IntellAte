"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useSendFiles, type SendableFile } from "@/app/create/send-files";
import type { UploadGrant } from "@/app/create/actions";
import { MAX_SHOTS, MAX_SHOT_BYTES, PROBLEM_AREAS, SEVERITY, type ProblemArea, type Severity } from "@/lib/support/options";
import { newKey, postForm } from "@/lib/support/post";

export type ReportDone = { id: string };

const DRAFT = "support:report";
type Draft = { area: ProblemArea | null; severity: Severity; details: string; where: string; name: string; reach: string };
type Shot = { id: string; file: File; url: string };

function readDraft(where: string): Draft {
  const blank: Draft = { area: null, severity: "annoying", details: "", where, name: "", reach: "" };
  try {
    const saved = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null") as Partial<Draft> | null;
    if (saved && typeof saved === "object") return { ...blank, ...saved, where: saved.where || where };
  } catch {}
  return blank;
}

/** What the browser can tell us that helps reproduce a problem. Nothing personal. */
function device() {
  try {
    return {
      ua: navigator.userAgent.slice(0, 300),
      screen: `${screen.width}×${screen.height}@${Math.round(devicePixelRatio * 10) / 10}x`,
      viewport: `${innerWidth}×${innerHeight}`,
      lang: navigator.language.slice(0, 24),
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone.slice(0, 60),
      theme: document.documentElement.dataset.theme ?? "",
    };
  } catch {
    return {};
  }
}

const fileId = () => `shot-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Report a problem, in three calm steps: what kind, what happened (with
 * optional screenshots, pasted or picked), and whether they'd like an update.
 * The draft survives a reload, a failed send never loses what they typed, and
 * a retry can't file the same report twice.
 */
export function ProblemReport({
  page,
  place,
  context = [],
  done,
  onDone,
}: {
  /** The page's path, sent to the studio. */
  page: string;
  /** What a person would call that page ("the Sitara design"), shown in the form. */
  place: string;
  context?: string[];
  done: ReportDone | null;
  onDone: (d: ReportDone) => void;
}) {
  const uid = useId();
  const [draft, setDraft] = useState<Draft>(() => readDraft(place));
  const [step, setStep] = useState<1 | 2 | 3>(() => (draft.area ? (draft.details.trim().length >= 10 ? 3 : 2) : 1));
  const [shots, setShots] = useState<Shot[]>([]);
  const [company, setCompany] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [key] = useState(newKey);
  const [sent, setSent] = useState<{ id: string; uploads: UploadGrant[] } | null>(null);
  const shotsRef = useRef<Shot[]>([]);
  const headRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    shotsRef.current = shots;
  }, [shots]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) =>
    setDraft((d) => {
      const next = { ...d, [k]: v };
      try {
        sessionStorage.setItem(DRAFT, JSON.stringify(next));
      } catch {}
      return next;
    });

  // Free the screenshot previews when the card goes away.
  useEffect(() => () => shotsRef.current.forEach((s) => URL.revokeObjectURL(s.url)), []);

  const sendable: SendableFile[] = shots.map((s) => ({ id: s.id, name: s.file.name || "screenshot.png", type: s.file.type, size: s.file.size, blob: async () => s.file }));
  const { progress, finished } = useSendFiles(sent?.id ?? null, sent?.uploads ?? [], sendable);

  const go = (n: 1 | 2 | 3) => {
    setError("");
    setStep(n);
    requestAnimationFrame(() => headRef.current?.focus({ preventScroll: true }));
  };

  const addFiles = (files: Iterable<File>) => {
    setError("");
    const next = [...shots];
    for (const f of files) {
      if (!f.type.startsWith("image/")) {
        setError("Screenshots need to be pictures (PNG, JPG, HEIC…).");
        continue;
      }
      if (f.size > MAX_SHOT_BYTES) {
        setError(`${f.name || "That picture"} is over 10 MB. Try a smaller screenshot.`);
        continue;
      }
      if (next.length >= MAX_SHOTS) {
        setError(`Up to ${MAX_SHOTS} screenshots, please.`);
        break;
      }
      next.push({ id: fileId(), file: f, url: URL.createObjectURL(f) });
    }
    setShots(next);
  };
  const removeShot = (id: string) =>
    setShots((list) => {
      const gone = list.find((s) => s.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return list.filter((s) => s.id !== id);
    });

  if (done) {
    const uploading = sent && sent.uploads.length > 0 && !finished;
    const failed = progress.filter((p) => p.error);
    return (
      <div className="call-card call-done" role="status">
        <span className="call-tick" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="M5 12.5 10 17l9-10" />
          </svg>
        </span>
        <strong>Report received</strong>
        <dl>
          <div>
            <dt>Reference</dt>
            <dd className="call-ref">{done.id}</dd>
          </div>
          {sent && sent.uploads.length > 0 && (
            <div>
              <dt>Screenshots</dt>
              <dd>
                {uploading
                  ? `Sending… ${progress.filter((p) => p.done === p.total && !p.error).length} of ${sent.uploads.length}`
                  : failed.length
                    ? `${sent.uploads.length - failed.length} of ${sent.uploads.length} sent`
                    : "All sent"}
              </dd>
            </div>
          )}
        </dl>
        <p>
          Thank you, this helps. The studio reviews every report{draft.reach ? " and will update you once it's sorted" : ""}. Quote the reference if you
          follow up.
        </p>
      </div>
    );
  }

  const submit = async () => {
    if (sending) return;
    if (!draft.area) return go(1);
    if (draft.details.trim().length < 10) return go(2);
    setSending(true);
    setError("");
    const res = await postForm<{ id: string; uploads: UploadGrant[] }>(
      "/api/support/report",
      {
        ...draft,
        shots: shots.map((s) => ({ id: s.id, name: (s.file.name || "screenshot.png").slice(0, 120), type: s.file.type, size: s.file.size })),
        device: device(),
        context,
        page,
        company,
      },
      key,
    );
    setSending(false);
    if (!res.ok) return setError(res.error);
    try {
      sessionStorage.removeItem(DRAFT);
    } catch {}
    setSent({ id: res.id, uploads: res.uploads });
    onDone({ id: res.id });
  };

  const titles = { 1: "What went wrong?", 2: "Tell us what happened", 3: "Want an update?" } as const;
  const subs = {
    1: "Pick the closest one. It helps us route it to the right person.",
    2: "What you did, what you expected, and what happened instead.",
    3: "Optional. Leave an email or WhatsApp number and we'll tell you when it's fixed.",
  } as const;

  return (
    <div className="call-card report-card">
      <div className="call-head" ref={headRef} tabIndex={-1}>
        <span className="call-step">Report a problem · {step} of 3</span>
        <strong>{titles[step]}</strong>
        <span className="call-sub">{subs[step]}</span>
      </div>

      {step === 1 && (
        <>
          <div className="report-areas" role="radiogroup" aria-label="What went wrong?">
            {(Object.keys(PROBLEM_AREAS) as ProblemArea[]).map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={draft.area === a}
                className="report-area"
                onClick={() => {
                  set("area", a);
                  go(2);
                }}
              >
                <span>{PROBLEM_AREAS[a].label}</span>
                <small>{PROBLEM_AREAS[a].hint}</small>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <form
          className="call-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.details.trim().length < 10) return setError("A sentence or two is enough, so we can find it.");
            go(3);
          }}
        >
          <label htmlFor={`${uid}-details`}>What happened?</label>
          <textarea
            id={`${uid}-details`}
            value={draft.details}
            onChange={(e) => set("details", e.target.value)}
            onPaste={(e) => {
              const pics = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
              if (pics.length) {
                e.preventDefault();
                addFiles(pics);
              }
            }}
            rows={4}
            maxLength={2000}
            placeholder="e.g. I tapped Preview on the Sitara card and the music didn't play on my iPhone."
            required
          />
          <label htmlFor={`${uid}-where`}>Where did it happen?</label>
          <input id={`${uid}-where`} value={draft.where} onChange={(e) => set("where", e.target.value)} maxLength={200} placeholder="e.g. the Sitara design, or the order page" />

          <span className="report-label">How much is it affecting you?</span>
          <div className="report-severity" role="radiogroup" aria-label="How much is it affecting you?">
            {(Object.keys(SEVERITY) as Severity[]).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={draft.severity === s} onClick={() => set("severity", s)}>
                {SEVERITY[s].label}
              </button>
            ))}
          </div>

          <span className="report-label">Screenshots (optional, up to {MAX_SHOTS})</span>
          <div className="report-shots">
            {shots.map((s) => (
              <figure key={s.id} className="report-shot">
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of the visitor's own picture */}
                <img src={s.url} alt={s.file.name || "Screenshot"} />
                <button type="button" onClick={() => removeShot(s.id)} aria-label={`Remove ${s.file.name || "screenshot"}`}>
                  ×
                </button>
              </figure>
            ))}
            {shots.length < MAX_SHOTS && (
              <label className="report-add">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <span aria-hidden="true">+</span>
                <small>Add or paste</small>
              </label>
            )}
          </div>

          {error && (
            <p className="call-error" role="alert">
              {error}
            </p>
          )}
          <div className="call-actions">
            <button type="button" className="call-back" onClick={() => go(1)}>
              Back
            </button>
            <button type="submit" className="call-primary">
              Continue
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <form
          className="call-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label htmlFor={`${uid}-name`}>Your name (optional)</label>
          <input id={`${uid}-name`} value={draft.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" maxLength={80} />
          <label htmlFor={`${uid}-reach`}>Email or WhatsApp (optional)</label>
          <input
            id={`${uid}-reach`}
            value={draft.reach}
            onChange={(e) => set("reach", e.target.value)}
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com or 03xx xxxxxxx"
            maxLength={120}
          />
          <p className="report-privacy">
            Only the studio sees this. We also include your browser and screen size so we can reproduce the problem; nothing else.
          </p>
          <input className="call-hp" tabIndex={-1} aria-hidden="true" autoComplete="off" value={company} onChange={(e) => setCompany(e.target.value)} />
          {error && (
            <p className="call-error" role="alert">
              {error}
            </p>
          )}
          <div className="call-actions">
            <button type="button" className="call-back" onClick={() => go(2)} disabled={sending}>
              Back
            </button>
            <button type="submit" className="call-primary" disabled={sending} aria-busy={sending}>
              {sending ? "Sending…" : "Send report"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
