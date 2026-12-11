// Renders both cuts of the launch film into the site's public/intro/.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const out = new URL("../public/intro/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
for (const [id, file] of [["Wide", "launch-wide.mp4"], ["Tall", "launch-tall.mp4"]]) {
  execFileSync(
    "npx",
    ["remotion", "render", "src/index.ts", id, `${out}${file}`, "--codec=h264", "--crf=17", "--x264-preset=slow", "--pixel-format=yuv420p", "--muted", "--log=error"],
    { stdio: "inherit" },
  );
  console.log("rendered", file);
}
