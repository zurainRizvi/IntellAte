/**
 * Editable animation parameters. Angles in degrees, distances in galaxy radii,
 * screenX/screenY as viewport fractions where the camera target lands on screen.
 */
export type CameraPose = {
  inclination: number; // 90 = edge-on, 0 = face-on
  azimuth: number;
  roll: number;
  distance: number;
  screenX: number;
  screenY: number;
  /** Camera target offset from the core along the disc, in galaxy radii. */
  targetOffset: number;
};

export type Layout = "desktop" | "mobile";

/**
 * `match` reproduces the last frame of the launch film at height-fit framing
 * (core at 52.4% / 55.8% of the portrait frame, major axis rising upper-right),
 * so the film can dissolve straight into the live galaxy.
 */
const matchPose: CameraPose = {
  inclination: 73,
  azimuth: 0,
  roll: -65,
  distance: 0.85,
  screenX: 0.5,
  screenY: 0.558,
  targetOffset: 0,
};

export const poses: Record<Layout, Record<"arrival" | "match" | "hero" | "face", CameraPose>> = {
  desktop: {
    arrival: { inclination: 88, azimuth: -38, roll: -80, distance: 0.62, screenX: 0.5, screenY: 0.5, targetOffset: 0.38 },
    match: matchPose,
    hero: { ...matchPose, screenX: 0.6, distance: 0.95 },
    face: { inclination: 14, azimuth: 42, roll: -6, distance: 2.0, screenX: 0.66, screenY: 0.5, targetOffset: 0 },
  },
  mobile: {
    arrival: { inclination: 88, azimuth: -38, roll: -80, distance: 0.7, screenX: 0.5, screenY: 0.5, targetOffset: 0.38 },
    match: matchPose,
    hero: { ...matchPose, screenX: 0.56, screenY: 0.8, distance: 1.4 },
    face: { inclination: 16, azimuth: 42, roll: -6, distance: 4.6, screenX: 0.5, screenY: 0.3, targetOffset: 0 },
  },
};

export const motion = {
  fov: 50,
  /** Side approach into the hero framing on first paint. */
  arrivalSeconds: 3.4,
  /** After the launch film ends, glide from its last frame into the hero framing. */
  settleSeconds: 2.6,
  /** Scroll length of the journey stage, in viewport heights. */
  stageLengthVh: 560,
  /** Camera damping toward the scroll target (higher settles faster). */
  cameraDamping: 3.2,
  /** Idle galaxy rotation: seconds per outer-disc revolution. */
  outerRotationPeriod: 900,
  timeline: {
    heroOut: [0.0, 0.1],
    orbit: [0.0, 0.92],
    branch: [0.1, 0.24],
    /** Four showcase cards, one after another across the blank galaxy scroll. */
    cards: [
      [0.13, 0.24],
      [0.3, 0.41],
      [0.47, 0.58],
      [0.64, 0.76],
    ] as const,
  },
} as const;
