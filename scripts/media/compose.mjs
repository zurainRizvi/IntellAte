#!/usr/bin/env node
/**
 * Composes each card's original background-music loop entirely in code
 * (no samples), renders 44.1 kHz stereo, masters it to about -16 LUFS with
 * a true-peak ceiling, and encodes public/cards/<slug>/music.m4a (AAC).
 *
 * Usage:  node scripts/media/compose.mjs [slug…]     (default: all 15 cards)
 * Env:    FFMPEG=/path/to/ffmpeg   KEEP_WAV=dir (also keep the mastered WAVs)
 *
 * Deterministic: every random choice comes from a PRNG seeded by the slug,
 * so re-runs produce identical audio. Loops are seamless: note tails and the
 * reverb tail wrap around to the start, and all filters/limiting run over two
 * copies of the loop so their state at the join matches continuous playback.
 * Scores live in scripts/media/synth/tracks.mjs.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { TRACKS } from "./synth/tracks.mjs";
import { masterSong, wavBuffer } from "./synth/master.mjs";

const FFMPEG = process.env.FFMPEG ?? join(homedir(), ".intellate-tools/node_modules/ffmpeg-static/ffmpeg");
const OUT = resolve(import.meta.dirname, "../../public/cards");
const BITRATE = "112k";

const slugs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TRACKS);
for (const s of slugs) if (!TRACKS[s]) throw new Error(`unknown card "${s}". Known: ${Object.keys(TRACKS).join(", ")}`);

const tmp = mkdtempSync(join(tmpdir(), "intellate-music-"));
try {
  for (const slug of slugs) {
    const t0 = Date.now();
    const { song, master } = TRACKS[slug]();
    const { L, R, lufs, limiter } = masterSong(song, master);
    const wav = join(process.env.KEEP_WAV ?? tmp, `${slug}.wav`);
    if (process.env.KEEP_WAV) mkdirSync(process.env.KEEP_WAV, { recursive: true });
    writeFileSync(wav, wavBuffer(L, R));
    const dir = join(OUT, slug);
    mkdirSync(dir, { recursive: true });
    const out = join(dir, "music.m4a");
    const res = spawnSync(FFMPEG, [
      "-hide_banner", "-loglevel", "error", "-y", "-i", wav,
      "-c:a", "aac", "-b:a", BITRATE, "-ar", "44100", "-ac", "2",
      "-map_metadata", "-1", "-movflags", "+faststart", out,
    ], { stdio: "inherit" });
    if (res.status !== 0) throw new Error(`ffmpeg failed for ${slug}`);
    const kb = (statSync(out).size / 1024).toFixed(0);
    console.log(`${slug.padEnd(20)} ${song.bpm} bpm  ${song.dur.toFixed(1)} s  ${lufs.toFixed(1)} LUFS  limiter max ${limiter.maxGrDb.toFixed(1)} dB (${limiter.pctOver1dB.toFixed(1)}% >1 dB)  ${kb} KB  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
