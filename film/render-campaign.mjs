// Campaign 1: copies the card footage it needs from the site, then renders the five reels
// (and a contact sheet of stills per reel) into out/campaign/.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";

const site = new URL("../public/cards/", import.meta.url).pathname;
const media = new URL("./public/campaign/", import.meta.url).pathname;
const out = new URL("./out/campaign/", import.meta.url).pathname;
mkdirSync(media, { recursive: true });
mkdirSync(out, { recursive: true });
for (const f of ["sitara/opening.mp4", "noor-e-safar/baraat.mp4", "rang-mahal/mehndi.mp4", "sehra/opening.mp4"]) copyFileSync(site + f, media + f.replace("/", "-"));
for (const c of ["sitara", "rang-mahal", "gulnar", "noor-e-safar", "shaam"]) copyFileSync(`${site}${c}/music.m4a`, `${media}${c}-music.m4a`);
for (const c of ["sitara", "rang-mahal", "gulnar", "sehra", "shaam", "noor-e-safar"]) copyFileSync(`${site}${c}/opening-poster.jpg`, `${media}${c}-opening-poster.jpg`);
copyFileSync(new URL("./public/media/lantern-journey.mp4", import.meta.url).pathname, media + "lantern-journey.mp4");

const only = process.argv[2];
const reels = [
  ["Reel1Meet", "1-meet-intellate.mp4"],
  ["Reel2NotAPdf", "2-not-a-pdf.mp4"],
  ["Reel3HowToOrder", "3-how-to-order.mp4"],
  ["Reel4GuestsSee", "4-what-guests-see.mp4"],
  ["Reel5ImagineIt", "5-imagine-it.mp4"],
];
for (const [id, file] of reels) {
  if (only && !id.includes(only)) continue;
  execFileSync("npx", ["remotion", "render", "src/index.ts", id, out + file, "--codec=h264", "--crf=18", "--pixel-format=yuv420p", "--audio-codec=aac", "--log=error"], { stdio: "inherit" });
  console.log("rendered", file);
}
