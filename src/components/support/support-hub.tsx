"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Faq = { q: string; a: string };
let faqPromise: Promise<Faq[]> | null = null;
const loadFaqs = () =>
  (faqPromise ??= fetch("/api/support/faq")
    .then((r) => (r.ok ? (r.json() as Promise<Faq[]>) : []))
    .catch(() => {
      faqPromise = null;
      return [];
    }));

/**
 * Help & support inside Noor's chat: self-service answers. Each question opens
 * its answer right here, so there's no waiting on the model. Calls and problem
 * reports have their own buttons, so they aren't repeated here.
 */
export function SupportHub({ onAsk, onFollow }: { onAsk: (question: string) => void; onFollow: () => void }) {
  const [faqs, setFaqs] = useState<Faq[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    loadFaqs().then((list) => live && setFaqs(list));
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="call-card support-hub">
      <div className="call-head">
        <span className="call-step">Help & support</span>
        <strong>Quick answers</strong>
        <span className="call-sub">Tap a question, or type your own below and I&apos;ll answer.</span>
      </div>
      {faqs === null ? (
        <div className="support-faq-loading" aria-label="Loading answers" />
      ) : faqs.length ? (
        <ul className="support-faq">
          {faqs.map((f, i) => (
            <li key={f.q}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                <span>{f.q}</span>
                <i aria-hidden="true">{open === i ? "–" : "+"}</i>
              </button>
              {open === i && (
                <div className="support-answer">
                  <p>{f.a}</p>
                  <button type="button" onClick={() => onAsk(`${f.q} Tell me more.`)}>
                    Ask Noor more about this
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="call-sub">Answers didn&apos;t load. Just type your question below and I&apos;ll help.</p>
      )}
      <div className="support-links">
        <Link href="/help" onClick={onFollow}>
          Help centre
        </Link>
        <Link href="/contact" onClick={onFollow}>
          Message the studio
        </Link>
      </div>
    </div>
  );
}

export function Icon({ d, fill }: { d: string; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      {fill ? (
        <path fill="currentColor" d={d} />
      ) : (
        <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d={d} />
      )}
    </svg>
  );
}
