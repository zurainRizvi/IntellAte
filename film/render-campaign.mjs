// Campaign 1: copies the card footage it needs from the site, then renders the five reels
// (and a contact sheet of stills per reel) into out/campaign/.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";

const site = new URL("../public/cards/", import.meta.url).pathname;
const media = new URL("./public/campaign/", import.meta.url).pathname;
const out = new URL("./out/campaign/", import.meta.url).pathname;
mkdirSync(media, { recursive: true });
mkdirSync(out, { recursive: true });
const clips = {
  sitara: ["opening", "mehndi", "baraat", "waleema", "closing"],
  "noor-e-safar": ["opening", "baraat", "mehndi"],
  "rang-mahal": ["mehndi", "opening"],
  gulnar: ["opening"],
  sehra: ["opening"],
};
for (const [card, names] of Object.entries(clips)) for (const n of names) copyFileSync(`${site}${card}/${n}.mp4`, `${media}${card}-${n}.mp4`);
for (const c of ["sitara", "rang-mahal", "gulnar", "noor-e-safar", "shaam"]) copyFileSync(`${site}${c}/music.m4a`, `${media}${c}-music.m4a`);
const posters = { sitara: ["opening", "mehndi", "baraat", "waleema"], "rang-mahal": ["opening", "mehndi"], gulnar: ["opening"], sehra: ["opening"], shaam: ["opening"], "noor-e-safar": ["opening"] };
for (const [card, names] of Object.entries(posters)) for (const n of names) copyFileSync(`${site}${card}/${n}-poster.jpg`, `${media}${card}-${n}-poster.jpg`);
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
