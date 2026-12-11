"use client";

import { useEffect } from "react";

const KEYS = ["source", "medium", "campaign", "content", "term"] as const;
const COOKIE = "ia_src"; // read on the server by src/lib/attribution.ts
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days: weddings are planned over weeks

/**
 * Saves the UTM tags / Meta click id of the link a visitor arrived on, so the
 * request they send later says which post or ad brought them. The latest tagged
 * visit wins; untagged visits keep the earlier value.
 */
export function AttributionCapture() {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const k of KEYS) {
      const v = q.get(`utm_${k}`);
      if (v) found[k] = v.slice(0, 120).replace(/[^\w .:/@+-]/g, "");
    }
    const fbclid = q.get("fbclid");
    if (fbclid) found.fbclid = fbclid.slice(0, 300).replace(/[^\w-]/g, "");
    if (!Object.keys(found).length) return;
    found.landing = window.location.pathname.slice(0, 200);
    found.at = new Date().toISOString();
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(found))}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  }, []);
  return null;
}
