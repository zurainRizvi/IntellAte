"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Fbq = (...args: unknown[]) => void;
declare global {
  interface Window {
    fbq?: Fbq;
  }
}

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
const valid = /^\d{6,20}$/.test(PIXEL_ID);

/** Meta Pixel: PageView on every route. Renders nothing until NEXT_PUBLIC_META_PIXEL_ID is set. */
export function MetaPixel() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false; // the init snippet already sent the first PageView
      return;
    }
    window.fbq?.("track", "PageView");
  }, [pathname]);

  if (!valid) return null;
  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
    </Script>
  );
}

/** Fires the Pixel's Lead event once per request reference. */
export function useLeadEvent(id: string | null | undefined, kind: string) {
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (!id || sent.current === id) return;
    sent.current = id;
    window.fbq?.("track", "Lead", { content_category: kind }, { eventID: id });
  }, [id, kind]);
}
