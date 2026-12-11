// Renders the idea loops into the site's public/create/ideas/ (mp4 + poster), after
// render-campaign.mjs has copied the footage they use.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const out = new URL("../public/create/ideas/", import.meta.url).pathname;
const ffmpeg = `${process.env.HOME}/.intellate-tools/node_modules/ffmpeg-static/ffmpeg`;
mkdirSync(out, { recursive: true });
const ideas = [
  ["IdeaLive", "live-stream"],
  ["IdeaVoice", "voice-note"],
  ["IdeaFilm", "your-film"],
  ["IdeaPhotos", "photo-story"],
  ["IdeaSong", "your-song"],
  ["IdeaLetter", "letter"],
  ["IdeaTour", "3d-world"],
];
for (const [id, file] of ideas) {
  execFileSync("npx", ["remotion", "render", "src/index.ts", id, `${out}${file}.mp4`, "--codec=h264", "--crf=26", "--pixel-format=yuv420p", "--muted", "--log=error"], { stdio: "inherit" });
  // Poster: a frame from the middle, as WebP.
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-ss", "3", "-i", `${out}${file}.mp4`, "-frames:v", "1", "-c:v", "libwebp", "-quality", "78", `${out}${file}.webp`]);
  console.log("rendered", file);
}
