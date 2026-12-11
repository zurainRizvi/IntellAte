/**
 * Mutable per-frame values shared between the GSAP timeline (writer of scroll
 * progress) and the render loop (sole owner of camera and uniforms). Kept out of
 * React state so scrolling never triggers re-renders.
 */
export const sceneState = {
  /** 0 = hero framing, 1 = face-on. Written by ScrollTrigger. */
  orbit: 0,
  /** 0..1 growth of the smoke branch. Written by ScrollTrigger. */
  branch: 0,
  paused: false,
  /**
   * How the camera reaches the hero framing. `settle` glides from the intro
   * film's last frame (the `match` pose); `arrival` is the side approach used
   * when there is no film or it was skipped.
   */
  entrance: null as null | { kind: "arrival" | "settle" | "none"; startedAt: number },
  /** Framing of the launch film's last frame on this screen (overrides the `match` pose). */
  match: null as null | { distance: number; screenX: number; screenY: number },
};

export function beginArrival() {
  sceneState.entrance = { kind: "arrival", startedAt: performance.now() };
}

export function beginEntrance(kind: "arrival" | "settle") {
  sceneState.entrance = { kind, startedAt: performance.now() };
}

export const sceneEvents = {
  introEnd: "intellate:intro-end",
  introReplay: "intellate:intro-replay",
  sceneFallback: "intellate:scene-fallback",
  motionPause: "intellate:motion-pause",
} as const;
