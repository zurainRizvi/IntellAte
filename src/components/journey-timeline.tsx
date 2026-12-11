"use client";

import { useEffect } from "react";
import type { gsap as Gsap } from "gsap";
import { motion } from "@/config/motion";
import { sceneEvents, sceneState } from "@/lib/scene-state";

/**
 * The one scroll timeline: orbit progress, hero exit, branch growth and
 * sequential showcase cards across the blank galaxy pages. GSAP is only
 * downloaded when the live scene runs; the static page never needs it.
 */
export function JourneyTimeline() {
  useEffect(() => {
    if (window.__intellateBoot?.scene !== "live") return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled) return;
      cleanup = start(gsap, ScrollTrigger);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return null;
}

function start(gsap: typeof Gsap, ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger) {
  {
    gsap.registerPlugin(ScrollTrigger);
    const { heroOut, orbit, branch, cards } = motion.timeline;
    const span = ([a, b]: readonly [number, number]) => b - a;

    const setActiveCard = (index: number | null, playing: number[] = []) => {
      document.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
        const i = Number(el.getAttribute("data-card"));
        el.setAttribute("data-active", index !== null && i === index ? "true" : "false");
        el.setAttribute("data-play", playing.includes(i) ? "true" : "false");
      });
    };

    let tl: gsap.core.Timeline | undefined;
    const ctx = gsap.context(() => {
      const cardEls = gsap.utils.toArray<HTMLElement>("[data-card]");
      gsap.set(cardEls, { autoAlpha: 0, y: 24, scale: 0.98 });

      tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: "#journey",
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            let active: number | null = null;
            cards.forEach((window, index) => {
              const fadeOutAt =
                index < cards.length - 1 ? cards[index + 1]![0] - 0.02 : 1;
              if (p >= window[0] && p < fadeOutAt) active = index;
            });
            // A chapter's film keeps playing through the turn and stops only once
            // the next chapter has fully arrived.
            const playing: number[] = [];
            cards.forEach((window, index) => {
              const next = cards[index + 1];
              const playUntil = next ? next[0] + span(next) * 0.6 : 1;
              if (p >= window[0] && p < playUntil) playing.push(index);
            });
            setActiveCard(active, playing);
          },
        },
      });

      tl.to(sceneState, { orbit: 1, duration: span(orbit) }, orbit[0])
        .to("[data-hero]", { autoAlpha: 0, y: -28, duration: span(heroOut) }, heroOut[0])
        .to("[data-scroll-hint]", { autoAlpha: 0, duration: 0.05 }, 0)
        .to(sceneState, { branch: 1, duration: span(branch) }, branch[0]);

      cards.forEach((window, index) => {
        const selector = `[data-card="${index}"]`;
        const nextStart = cards[index + 1]?.[0];
        const holdEnd = nextStart !== undefined ? nextStart - 0.02 : 0.92;
        const inDur = span(window) * 0.35;

        tl!.fromTo(
          selector,
          { autoAlpha: 0, y: 24, scale: 0.98 },
          { autoAlpha: 1, y: 0, scale: 1, duration: inDur, ease: "power2.out" },
          window[0],
        );

        if (index < cards.length - 1) {
          tl!.to(
            selector,
            { autoAlpha: 0, y: -16, scale: 0.99, duration: 0.05, ease: "power1.in" },
            holdEnd,
          );
        } else {
          // Keep the final card visible through the end of the journey.
          tl!.to(selector, { autoAlpha: 1, duration: 0.01 }, holdEnd);
        }
      });

      requestAnimationFrame(() => ScrollTrigger.refresh());
    });

    const revert = () => {
      ctx.revert();
      sceneState.orbit = 0;
      sceneState.branch = 0;
      setActiveCard(null);
    };

    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href="#work"]');
      const st = tl?.scrollTrigger;
      if (!link || !st || document.documentElement.dataset.scene !== "live") return;
      e.preventDefault();
      window.scrollTo({ top: st.start + (st.end - st.start) * cards[0][0], behavior: "smooth" });
      document.querySelector<HTMLElement>('[data-card="0"]')?.focus({ preventScroll: true });
    };

    document.addEventListener("click", onClick);
    document.addEventListener(sceneEvents.sceneFallback, revert);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener(sceneEvents.sceneFallback, revert);
      revert();
    };
  }
}
