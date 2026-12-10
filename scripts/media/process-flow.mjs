#!/usr/bin/env node
/**
 * Builds every card video from docs/media-map.md sources: trims, fits to
 * 720×1280 (cover), strips audio, encodes H.264 and writes a poster.
 *
 *   node scripts/media/process-flow.mjs [slug…]
 *
 * Output: public/cards/<slug>/<slot>.mp4 and <slot>-poster.jpg
 * Sources live outside the repo (~/Downloads); nothing is fetched.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const HOME = homedir();
const FF = join(HOME, ".intellate-tools/node_modules/ffmpeg-static/ffmpeg");
const FLOW = join(HOME, "Downloads/intellate-flow");
const DL = join(HOME, "Downloads");
const OUT = new URL("../../public/cards/", import.meta.url).pathname;

const flow = (n) => join(FLOW, `${n}.mp4`);
const own = (n) => join(DL, n);

/** slug → slot → { src, from?, to?, poster? (0–1 of duration) } */
const MAP = {
  "noor-e-safar": {
    opening: { src: flow("noor-opening") },
    mehndi: { src: flow("noor-mehndi") },
    baraat: { src: flow("noor-baraat") },
    waleema: { src: flow("noor-walima") },
    closing: { src: own("Velvet_curtains_closing_on_stage_20260927054733.mp4") },
  },
  sitara: {
    opening: { src: flow("sitara-opening") },
    mehndi: { src: flow("sitara-mehndi") },
    baraat: { src: flow("sitara-baraat") },
    waleema: { src: flow("sitara-walima") },
    closing: { src: own("Curtains_closing_on_wedding_stage_20260927195113.mp4") },
  },
  sehra: {
    opening: { src: own("02_Invitation_Curtain_Stage_Sunrise.mp4"), from: 4.0, to: 15.5 },
    baraat: { src: flow("sehra-baraat") },
    closing: { src: own("Car_driving_on_asphalt_road_20260927060717.mp4"), from: 0, to: 4.2 },
  },
  "rang-mahal": {
    opening: { src: own("Animated_wedding_celebration_ill…_20261004205814.mp4") },
    mehndi: { src: flow("rang-mahal-mehndi") },
    baraat: { src: own("Baraat_animation_candle_and_rose…_20260928012030.mp4") },
    closing: { src: own("gemini_generated_video_0700e46c.mp4"), from: 0, to: 3.2 },
  },
  gulnar: {
    opening: { src: own("Curtains_opening_for_wedding_inv…_20260927054611.mp4"), from: 3.8, to: 10 },
    baraat: { src: own("Animated_wedding_card_bride_groom_20261004214254.mp4") },
    waleema: { src: flow("gulnar-walima") },
    closing: { src: own("Wedding_truck_traveling_on_street_20260927060446.mp4"), from: 0, to: 2.8 },
  },
  shaam: {
    opening: { src: own("Bride_and_groom_under_moonlight_20261004200501.mp4") },
    waleema: { src: flow("shaam-walima") },
  },
  mehr: {
    event: { src: own("Curtains_opening_revealing_weddi…_1080p_20260927194549.mp4") },
    closing: { src: own("Wedding_invitation_video_sequence_1080p_20260927053413.mp4"), from: 7.0, to: 10 },
  },
  "dholak-raat": {
    event: { src: own("Mehndi_illustration_animation_1080p_20260928011946.mp4") },
    closing: { src: own("01_Kia_Procession_Save_The_Date.mp4"), from: 0, to: 5.0 },
  },
  kangan: { event: { src: own("Bride_and_groom_seated_together_20261004211821.mp4") } },
  "chandi-saal": { event: { src: own("Animation_of_wedding_illustration_1080p_20260928012124.mp4") } },
  "northbeam-gala": { opening: { src: flow("northbeam-gala-opening") } },
};

const only = process.argv.slice(2);
const slugs = only.length ? only : Object.keys(MAP);

for (const slug of slugs) {
  const slots = MAP[slug];
  if (!slots) throw new Error(`unknown slug ${slug}`);
  const dir = join(OUT, slug);
  mkdirSync(dir, { recursive: true });
  // Remove the previous round's regraded clips; music.m4a and other files stay.
  for (const f of readdirSync(dir)) if (/\.mp4$|-poster\.jpg$/.test(f)) rmSync(join(dir, f));

  for (const [slot, s] of Object.entries(slots)) {
    if (!existsSync(s.src)) throw new Error(`missing source for ${slug}/${slot}: ${s.src}`);
    const out = join(dir, `${slot}.mp4`);
    const trim = [...(s.from != null ? ["-ss", String(s.from)] : []), ...(s.to != null ? ["-to", String(s.to)] : [])];
    const vf = "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1,format=yuv420p";
    execFileSync(FF, ["-v", "error", "-y", ...trim, "-i", s.src, "-an", "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-movflags", "+faststart", out]);
    // Openings/closings: poster is the first frame (what shows before play). Events: a mid frame.
    const edge = slot === "opening" || slot === "closing";
    execFileSync(FF, [
      "-v", "error", "-y",
      ...(edge ? [] : ["-ss", "3.5"]),
      "-i", out, "-frames:v", "1", "-q:v", "4", join(dir, `${slot}-poster.jpg`),
    ]);
    console.log(`✓ ${slug}/${slot}`);
  }
}
