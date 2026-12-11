"use client";

import { useState, useSyncExternalStore } from "react";
import { openNoor } from "@/components/ask/ask-launcher";
import { CallRequest, type CallDone } from "@/components/ask/call-request";
import { ProblemReport, type ReportDone } from "./problem-report";

const noop = () => () => {};
/** The forms read the visitor's saved draft and local time, so they're drawn in the browser only. */
function useBrowser() {
  return useSyncExternalStore(noop, () => true, () => false);
}

function Placeholder() {
  return <div className="call-card support-skeleton" aria-hidden="true" />;
}

export function SchedulePane() {
  const ready = useBrowser();
  const [done, setDone] = useState<CallDone | null>(null);
  if (!ready) return <Placeholder />;
  return <CallRequest topic="" context={[]} page="/schedule" done={done} onDone={setDone} />;
}

export function ReportPane({ from, place }: { from: string; place: string }) {
  const ready = useBrowser();
  const [done, setDone] = useState<ReportDone | null>(null);
  if (!ready) return <Placeholder />;
  return <ProblemReport page={from || "/report"} place={place} done={done} onDone={setDone} />;
}

export function AskNoorButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => openNoor()}>
      {children}
    </button>
  );
}
