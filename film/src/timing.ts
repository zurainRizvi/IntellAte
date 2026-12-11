export const FPS = 60;
export const DURATION = 600; // 10 s

/** Frame marks for each beat. The website times its hand-off to `END`. */
export const T = {
  gridIn: 0,
  boxDraw: 24,
  insideText: 66,
  open: 156, // the box breaks
  outsideIn: 168,
  outsideOut: 290,
  form: 270, // galaxy begins to form
  whisper: 300,
  icons: 320,
  tilt: 372,
  rightPlace: 440,
  absorb: 470,
  collapse: 535,
  flare: 560,
  END: 600,
} as const;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const prog = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
export const ease = {
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  outQuint: (t: number) => 1 - Math.pow(1 - t, 5),
  in: (t: number) => t * t * t,
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  film: (t: number) => (t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2),
};

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function gauss(r: () => number) {
  return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
}
