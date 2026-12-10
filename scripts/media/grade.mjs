#!/usr/bin/env node
/**
 * Builds each card's unique video set from a shared pool of source clips.
 *
 * Every output is a re-cut of a source clip: trimmed (to drop any baked-in
 * text), optionally reversed (a closing curtain becomes an opening one) or
 * mirrored, colour-graded to the card's palette, scaled to 720×1280, encoded
 * as H.264 (no audio, faststart), with a first-frame poster.
 *
 * Usage:  node scripts/media/grade.mjs [design…]   (default: all designs)
 * Env:    FFMPEG=/path/to/ffmpeg  SOURCES=/path/to/clips  (defaults below)
 *
 * Source clips are NOT committed; outputs in public/cards/<design>/ are.
 * Never add a source whose frames show real names, dates or monograms
 * unless the trim window excludes them (check with a contact sheet first).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const FFMPEG = process.env.FFMPEG ?? join(homedir(), ".intellate-tools/node_modules/ffmpeg-static/ffmpeg");
const SOURCES = process.env.SOURCES ?? join(homedir(), "Downloads");
const OUT = resolve(import.meta.dirname, "../../public/cards");

/** Source pool (file names under SOURCES). `from`/`to` are safe trim windows in seconds. */
const src = {
  curtainOpenTent: { file: "Curtains_opening_for_wedding_inv…_20260927054611.mp4", from: 3.6 }, // first 3.5s show a real host name
  curtainOpenArches: { file: "Curtains_opening_revealing_weddi…_1080p_20260927194549.mp4" },
  stageDuskToNightClose: { file: "Curtains_closing_on_wedding_stage_20260927195113.mp4" },
  redVelvetNightClose: { file: "Red_velvet_curtains_closing_stage_20260927054846.mp4" },
  velvetSunsetClose: { file: "Velvet_curtains_closing_on_stage_20260927054733.mp4" },
  curtainSunriseStage: { file: "02_Invitation_Curtain_Stage_Sunrise.mp4", from: 5.2 }, // early frames show a real host name
  floralArchesNight: { file: "Wedding_invitation_video_sequence_1080p_20260927053413.mp4", from: 6.6 }, // early frames show names
  monogramCurtainArch: { file: "25ffc741c7d9dbbcf54cdec117567131.mp4", from: 3.4 }, // early frames show a monogram
  crimsonDomesCouple: { file: "Animated_wedding_card_bride_groom_20261004214254.mp4" },
  marigoldDhol: { file: "Animated_wedding_celebration_ill…_20261004205814.mp4" },
  moonlitStaircaseGown: { file: "Animation_of_wedding_illustration_1080p_20260928012124.mp4" },
  palaceStairsDance: { file: "Baraat_animation_candle_and_rose…_20260928012030.mp4" },
  orangeSeatedCouple: { file: "Bride_and_groom_seated_together_20261004211821.mp4" },
  silverMoonCouple: { file: "Bride_and_groom_under_moonlight_20261004200501.mp4" },
  dholakFamily: { file: "Mehndi_illustration_animation_1080p_20260928011946.mp4" },
};

/** Colour grades (ffmpeg filter fragments). */
const grade = {
  none: "",
  crimson: "colorbalance=rs=.08:gs=-.04:bs=-.06:rm=.06:bm=-.04,eq=saturation=1.12:contrast=1.05",
  gold: "colortemperature=temperature=4600,eq=saturation=1.15:gamma=1.03",
  marigold: "colorbalance=rs=.05:gs=.03:bs=-.08:rh=.04:bh=-.06,eq=saturation=1.2",
  emerald: "colorbalance=rs=-.05:gs=.06:bs=-.02:gm=.04,eq=saturation=1.08",
  midnight: "colortemperature=temperature=9200,colorbalance=bs=.08:bm=.05:rh=-.04,eq=saturation=.82:brightness=-.03:contrast=1.06",
  silver: "colortemperature=temperature=8000,eq=saturation=.6:contrast=1.04",
  redToNavy: "hue=h=-138:s=.85,eq=brightness=-.04:contrast=1.08",
  blush: "colorbalance=rs=.06:gs=-.02:bs=.03:rh=.05:bh=.02,eq=saturation=.95:gamma=1.04",
  pomegranate: "colorbalance=rs=.07:gs=-.05:bs=.01,eq=saturation=1.1:contrast=1.04",
  sageVelvet: "hue=s=.28,colorbalance=rs=-.04:gs=.05:bs=-.01:rm=-.03:gm=.04,eq=gamma=1.06:contrast=1.02",
  sage: "colorbalance=rs=-.04:gs=.04:bs=-.01:rh=-.02:gh=.03,eq=saturation=.72:gamma=1.04",
  pearl: "eq=saturation=.55:gamma=1.06:contrast=.96,colortemperature=temperature=6200",
  teal: "colorbalance=rs=-.06:gs=.02:bs=.06,eq=saturation=1.05",
  warmPaper: "colortemperature=temperature=5200,eq=saturation=.9:gamma=1.05",
};

/**
 * design → output name → recipe.
 * Recipe: { src, grade, reverse?, mirror?, zoom? (1.0–1.2 centre crop), speed? (0.5–1.5), from? (overrides the source trim) }
 */
const recipes = {
  sehra: {
    opening: { src: "redVelvetNightClose", grade: "crimson", reverse: true },
    baraat: { src: "crimsonDomesCouple", grade: "crimson" },
    closing: { src: "velvetSunsetClose", grade: "crimson", mirror: true },
  },
  "rang-mahal": {
    opening: { src: "curtainOpenArches", grade: "gold" },
    mehndi: { src: "marigoldDhol", grade: "marigold" },
    baraat: { src: "orangeSeatedCouple", grade: "emerald", mirror: true },
  },
  sitara: {
    opening: { src: "stageDuskToNightClose", grade: "midnight", reverse: true },
    mehndi: { src: "curtainOpenTent", grade: "midnight", mirror: true },
    baraat: { src: "silverMoonCouple", grade: "silver" },
    waleema: { src: "floralArchesNight", grade: "silver", zoom: 1.08 },
    closing: { src: "redVelvetNightClose", grade: "redToNavy", from: 3.5 },
  },
  gulnar: {
    opening: { src: "curtainSunriseStage", grade: "blush" },
    baraat: { src: "palaceStairsDance", grade: "pomegranate" },
    waleema: { src: "monogramCurtainArch", grade: "blush", zoom: 1.12, speed: 0.75 },
  },
  shaam: {
    opening: { src: "velvetSunsetClose", grade: "sageVelvet", reverse: true },
    waleema: { src: "curtainOpenTent", grade: "sage", zoom: 1.1 },
  },
  mehr: {
    opening: { src: "curtainOpenArches", grade: "pearl", mirror: true, zoom: 1.06 },
  },
  "dholak-raat": {
    dholki: { src: "dholakFamily", grade: "warmPaper" },
  },
  "chandi-saal": {
    anniversary: { src: "moonlitStaircaseGown", grade: "teal" },
  },
};

function run(args) {
  const r = spawnSync(FFMPEG, args, { stdio: ["ignore", "ignore", "pipe"] });
  if (r.status !== 0) throw new Error(r.stderr?.toString().split("\n").slice(-6).join("\n"));
}

function build(design, name, recipe) {
  const source = src[recipe.src];
  const input = join(SOURCES, source.file);
  if (!existsSync(input)) throw new Error(`missing source ${input}`);
  const dir = join(OUT, design);
  mkdirSync(dir, { recursive: true });
  const mp4 = join(dir, `${name}.mp4`);
  const jpg = join(dir, `${name}.jpg`);

  const z = recipe.zoom ?? 1;
  const filters = [
    // Normalise to portrait 720×1280 (centre-crop landscape sources), then optional zoom.
    "scale=720:1280:force_original_aspect_ratio=increase",
    "crop=720:1280",
    z > 1 ? `scale=iw*${z}:ih*${z},crop=720:1280` : "",
    recipe.mirror ? "hflip" : "",
    recipe.reverse ? "reverse" : "",
    recipe.speed ? `setpts=PTS/${recipe.speed}` : "",
    grade[recipe.grade],
    "format=yuv420p",
  ].filter(Boolean);

  const trim = [];
  const from = recipe.from ?? source.from;
  if (from) trim.push("-ss", String(from));
  if (source.to) trim.push("-to", String(source.to));

  run(["-v", "error", "-y", ...trim, "-i", input, "-an", "-vf", filters.join(","), "-r", "24", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-movflags", "+faststart", mp4]);
  run(["-v", "error", "-y", "-i", mp4, "-frames:v", "1", "-q:v", "4", jpg]);
  const kb = Math.round(statSync(mp4).size / 1024);
  console.log(`  ${design}/${name}.mp4  ${kb} KB`);
}

const only = process.argv.slice(2);
for (const [design, outputs] of Object.entries(recipes)) {
  if (only.length && !only.includes(design)) continue;
  console.log(design);
  for (const [name, recipe] of Object.entries(outputs)) build(design, name, recipe);
}
