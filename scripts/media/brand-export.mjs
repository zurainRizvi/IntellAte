#!/usr/bin/env node
/**
 * Exports the IntellAte logo for social profiles:
 *   public/brand/intellate-profile.png   1080×1080  play-pose mark (Instagram / Facebook picture)
 *   public/brand/intellate-cover.png     1640×624   full lockup (Facebook cover)
 *   public/brand/intellate-logo.mp4      1080×1080  6 s seamless loop of the logo animation
 *   public/brand/intellate-cover.mp4     1640×624   same loop, cover size
 *
 * Usage: node scripts/media/brand-export.mjs
 * Needs Google Chrome (Playwright channel "chrome") and network for the Instrument Serif font.
 * The motion matches src/components/brand/logo.tsx: the A turns into play (0.3–1.2 s),
 * the name is written (1.25–1.95 s), the tagline is typed (2–2.8 s); then it reverses to loop.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const FFMPEG = process.env.FFMPEG ?? join(homedir(), ".intellate-tools/node_modules/ffmpeg-static/ffmpeg");
const OUT = resolve(import.meta.dirname, "../../public/brand");
const FPS = 30;
const SECONDS = 6;

const LIB = String.raw`
const NS='http://www.w3.org/2000/svg',IV='#f4f1ea',GD='#d4af6a',F="'Instrument Serif', Georgia, serif";
const s=document.getElementById('s'),W=+s.getAttribute('width'),H=+s.getAttribute('height');
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
const cl=x=>Math.max(0,Math.min(1,x)),io=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const seg=(t,a,b)=>io(cl((t-a)/(b-a)));
const CORNERS=[[0,-59.5],[55.5,51.5],[-55.5,51.5]];
// Shrink just enough that the turning A never reaches past the I (outer stroke corners, miter joins).
const fit=u=>{const a=Math.PI/2*u;return Math.min(1,55.5/Math.max(...CORNERS.map(([x,y])=>x*Math.sin(a)+y*Math.cos(a))))};
const fwdBack=(t,a,b,c,d)=>t<(b+c)/2?seg(t,a,b):1-seg(t,c,d);
let R;
window.build=async(mode)=>{
  await document.fonts.load("60px 'Instrument Serif'");
  const defs=el('defs',{},s),root=el('g',{},s);
  el('rect',{x:31,y:-44.4,width:13,height:88.8,fill:IV},root);
  const g=el('g',{},root);
  const base=el('path',{d:'M-45 45 L0 -45 L45 45 Z',fill:'none',stroke:IV,'stroke-width':13,'stroke-miterlimit':10},g);
  el('path',{d:'M-22 17 H22',stroke:GD,'stroke-width':9},g);
  R={g,base};
  let box={x0:29,x1:142,y0:-46,y1:46},target=.5;
  if(mode!=='mark'){
    const c1=el('rect',{x:146,y:-60,height:90,width:0},el('clipPath',{id:'c1'},defs));
    const name=el('text',{x:150,y:21,'font-family':F,'font-size':60,fill:IV,'clip-path':'url(#c1)'},root);
    name.innerHTML='Intell<tspan fill="'+GD+'">A</tspan>te';
    const c2=el('rect',{x:148,y:30,height:40,width:0},el('clipPath',{id:'c2'},defs));
    const tag=el('text',{x:150,y:55,'font-family':F,'font-size':22,fill:GD,'clip-path':'url(#c2)'},root);
    tag.textContent='IntellectualAutomations';
    const nw=name.getComputedTextLength(),tw=tag.getComputedTextLength();
    const k1=el('rect',{y:-27,width:2.5,height:56,fill:GD},root),k2=el('rect',{y:38,width:1.5,height:22,fill:GD},root);
    Object.assign(R,{c1,c2,nw,tw,k1,k2});
    box={x0:30,x1:150+Math.max(nw,tw)+4,y0:-46,y1:62};target=mode==='cover'?.4:.72;
  }
  const bw=box.x1-box.x0,bh=box.y1-box.y0,sc=Math.min(W*target/bw,H*(mode==='cover'?.42:.6)/bh);
  root.setAttribute('transform','translate('+((W-bw*sc)/2-box.x0*sc)+' '+((H-bh*sc)/2-box.y0*sc)+') scale('+sc+')');
};
window.render=t=>{
  const u=fwdBack(t,.3,1.2,5.25,5.9);
  R.g.setAttribute('transform','translate(96 0) rotate('+90*u+') scale('+(.8*fit(u))+')');
  R.base.setAttribute('stroke-dasharray',u>.999?'none':(u<.002?200.5:201.3+90*u)+' 400');
  if(!R.c1)return;
  const w=fwdBack(t,1.25,1.95,4.95,5.3),v=fwdBack(t,2,2.8,4.7,5);
  R.c1.setAttribute('width',w>0?R.nw*w+6:0);R.c2.setAttribute('width',v>0?R.tw*v+4:0);
  R.k1.setAttribute('x',150+R.nw*w);R.k1.setAttribute('opacity',w>.003&&w<.997?1:0);
  R.k2.setAttribute('x',150+R.tw*v);R.k2.setAttribute('opacity',v>.003&&v<.997?1:0);
};`;

const html = (w, h) =>
  `<!doctype html><html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&display=swap"><style>html,body{margin:0;background:#0b0b0c}svg{display:block}</style></head><body><svg id="s" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"></svg><script>${LIB}</script></body></html>`;

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });

async function open(w, h, mode) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(html(w, h), { waitUntil: "networkidle" });
  await page.evaluate((m) => window.build(m), mode);
  return page;
}

async function still(file, w, h, mode, t = 3.5) {
  const page = await open(w, h, mode);
  await page.evaluate((x) => window.render(x), t);
  await page.screenshot({ path: join(OUT, file) });
  await page.close();
  console.log(`wrote public/brand/${file}`);
}

async function video(file, w, h, mode) {
  const page = await open(w, h, mode);
  const dir = mkdtempSync(join(tmpdir(), "ia-frames-"));
  for (let i = 0; i < FPS * SECONDS; i++) {
    await page.evaluate((x) => window.render(x), i / FPS);
    await page.screenshot({ path: join(dir, `f${String(i).padStart(4, "0")}.png`) });
  }
  await page.close();
  const r = spawnSync(FFMPEG, ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "f%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart", join(OUT, file)], { stdio: "inherit" });
  rmSync(dir, { recursive: true, force: true });
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${file}`);
  console.log(`wrote public/brand/${file}`);
}

try {
  await still("intellate-profile.png", 1080, 1080, "mark");
  await still("intellate-cover.png", 1640, 624, "cover");
  await video("intellate-logo.mp4", 1080, 1080, "square");
  await video("intellate-cover.mp4", 1640, 624, "cover");
} finally {
  await browser.close();
}
