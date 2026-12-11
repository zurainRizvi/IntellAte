// Renders the four orbit chapter films (+ a poster each) into the site's public/orbit/.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const out = new URL("../public/orbit/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const films = [
  ["Ch1Glance", "glance", 300],
  ["Ch2Cinematics", "cinematics", 140],
  ["Ch3Features", "features", 100],
  ["Ch4MadeYours", "made-yours", 380],
];
const only = process.argv[2];
for (const [id, name, posterFrame] of films) {
  if (only && only !== name) continue;
  const run = (args) => execFileSync("npx", ["remotion", ...args, "--log=error"], { stdio: "inherit" });
  run(["render", "src/index.ts", id, `${out}${name}.mp4`, "--codec=h264", "--crf=23", "--x264-preset=slow", "--pixel-format=yuv420p", "--muted"]);
  run(["still", "src/index.ts", id, `${out}${name}.jpg`, `--frame=${posterFrame}`, "--image-format=jpeg", "--jpeg-quality=82"]);
  // The site serves the WebP; the JPEG stays as the source still.
  run(["node", "-e", `require('sharp')('${out}${name}.jpg').webp({quality:78}).toFile('${out}${name}.webp')`]);
  console.log("rendered", name);
}
