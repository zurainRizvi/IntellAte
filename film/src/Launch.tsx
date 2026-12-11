import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as loadSans } from "@remotion/google-fonts/Geist";
import { T, clamp01, ease, gauss, prog, rng } from "./timing";

const serif = loadSerif("normal", { weights: ["400"] }).fontFamily;
const sans = loadSans("normal", { weights: ["400", "500"] }).fontFamily;

const GOLD = "#d9bb78";
const IVORY = "#f3ecdf";

/* ------------------------------------------------------------------ */
/* Deterministic scene data                                            */
/* ------------------------------------------------------------------ */

type Dust = { x: number; y: number; z: number; tw: number };
type Star = { r: number; a: number; spread: number; size: number; hue: number; bulge: boolean; neb?: boolean };

function makeDust(): Dust[] {
  const r = rng(7);
  return Array.from({ length: 260 }, () => ({ x: r() * 2 - 1, y: r() * 2 - 1, z: 0.2 + r() * 0.8, tw: r() * Math.PI * 2 }));
}

/** Two-armed spiral plus a bulge, in units of the galaxy radius. */
function makeGalaxy(): Star[] {
  const r = rng(20261211);
  const stars: Star[] = [];
  for (let i = 0; i < 5200; i++) {
    const arm = i % 2;
    const t = Math.pow(r(), 0.85);
    const rad = 0.05 + 0.95 * t;
    const a = arm * Math.PI + t * 4.4 + gauss(r) * 0.22 * (1 - t * 0.4);
    stars.push({ r: rad, a, spread: gauss(r) * 0.045 * (0.4 + rad), size: 0.6 + r() * r() * 2.2, hue: r(), bulge: false });
  }
  for (let i = 0; i < 1400; i++) {
    const rad = Math.abs(gauss(r)) * 0.12;
    stars.push({ r: rad, a: r() * Math.PI * 2, spread: 0, size: 0.5 + r() * 1.6, hue: r(), bulge: true });
  }
  // Soft clouds riding the arms give the disc body and colour.
  for (let i = 0; i < 520; i++) {
    const arm = i % 2;
    const t = 0.12 + r() * 0.85;
    const a = arm * Math.PI + t * 4.4 + gauss(r) * 0.16;
    stars.push({ r: 0.05 + 0.95 * t, a, spread: gauss(r) * 0.05, size: 14 + r() * 34, hue: r(), bulge: false, neb: true });
  }
  return stars;
}

/* ------------------------------------------------------------------ */

export const Launch: React.FC = () => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const tall = H > W;
  const u = Math.min(W, H) / 1080; // design unit
  const cx = W / 2;
  const cy = H / 2;

  const dust = useMemo(makeDust, []);
  const galaxy = useMemo(makeGalaxy, []);
  const canvas = useRef<HTMLCanvasElement>(null);

  /* -------- beats -------- */
  const open = prog(f, T.open, T.open + 70); // box breaks, grid flies past
  const formed = prog(f, T.form, T.form + 110);
  const tilt = ease.inOut(prog(f, T.tilt, T.tilt + 110));
  const collapse = ease.in(prog(f, T.collapse, T.flare + 6));
  const fadeAll = prog(f, T.flare + 4, T.END - 4);

  // Galaxy geometry, shared by canvas and icons.
  const R = (tall ? 500 : 430) * u;
  const gy = cy + (tall ? 0 : -40 * u * (1 - tilt)) + tilt * (tall ? 170 : 110) * u;
  const squash = 1 - tilt * 0.6;
  const roll = (-28 * tilt * Math.PI) / 180;
  const spin = f * 0.0042;
  const project = (rad: number, ang: number, off = 0) => {
    const x0 = Math.cos(ang) * rad + Math.cos(ang + Math.PI / 2) * off;
    const y0 = (Math.sin(ang) * rad + Math.sin(ang + Math.PI / 2) * off) * squash;
    return { x: cx + (x0 * Math.cos(roll) - y0 * Math.sin(roll)), y: gy + (x0 * Math.sin(roll) + y0 * Math.cos(roll)) };
  };

  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    // Deep-space ground: a faint warm lift at the centre, never flat black.
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) * 0.6);
    bg.addColorStop(0, "#0b0a0e");
    bg.addColorStop(0.55, "#050507");
    bg.addColorStop(1, "#000");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.globalCompositeOperation = "lighter";

    // Dust: drifts, then streaks outward as we break out of the box.
    const warp = Math.sin(open * Math.PI) * (1 - open * 0.3);
    for (const d of dust) {
      const z = 1 + open * 3.2 * d.z;
      const x = cx + d.x * W * 0.55 * z + Math.sin(f / 90 + d.tw) * 6 * u;
      const y = cy + d.y * H * 0.55 * z - f * 0.08 * d.z * u;
      const tw = 0.55 + 0.45 * Math.sin(f / 22 + d.tw);
      const a = (0.1 + 0.32 * d.z) * tw * (1 - fadeAll * 0.6);
      if (warp > 0.02) {
        const len = warp * 90 * d.z * u;
        const dx = x - cx;
        const dy = y - cy;
        const n = Math.hypot(dx, dy) || 1;
        ctx.strokeStyle = `rgba(243,236,223,${a})`;
        ctx.lineWidth = 1.2 * u * d.z;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - (dx / n) * len, y - (dy / n) * len);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(243,236,223,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.1 * u * d.z, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Galaxy: forms from the centre outward, spins with differential rotation.
    if (f >= T.form - 2) {
      const vis = 1 - fadeAll;
      for (const s of galaxy) {
        const appear = clamp01((formed * 1.35 - s.r * 0.35) / 1);
        if (appear <= 0) continue;
        const rad = s.r * R * ease.outQuint(appear) * (1 - collapse);
        const ang = s.a - spin * (0.9 / (0.25 + s.r)) - (1 - ease.out(appear)) * 1.6;
        const p = project(rad, ang, s.spread * R * (1 - collapse));
        if (s.neb) {
          const col = s.hue < 0.5 ? "214,170,110" : s.hue < 0.8 ? "150,160,230" : "220,120,130";
          const na = appear * vis * 0.05 * (1 - collapse);
          const rr = s.size * u;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
          g.addColorStop(0, `rgba(${col},${na})`);
          g.addColorStop(1, `rgba(${col},0)`);
          ctx.fillStyle = g;
          ctx.fillRect(p.x - rr, p.y - rr, rr * 2, rr * 2);
          continue;
        }
        const warm = s.bulge || s.r < 0.25;
        const col = warm ? "255,236,200" : s.hue < 0.72 ? "226,196,132" : "198,208,255";
        const a = appear * vis * (s.bulge ? 0.55 : 0.75) * (0.55 + 0.45 * Math.sin(f / 30 + s.hue * 20));
        ctx.fillStyle = `rgba(${col},${a})`;
        const sz = s.size * u * (1 + collapse * 0.6);
        ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
      }
      // Core glow.
      const core = Math.max(formed, 0) * (1 + collapse * 2.2) * vis;
      const g = ctx.createRadialGradient(cx, gy, 0, cx, gy, R * 0.5);
      g.addColorStop(0, `rgba(255,244,222,${0.7 * core})`);
      g.addColorStop(0.25, `rgba(232,200,140,${0.22 * core})`);
      g.addColorStop(1, "rgba(216,181,106,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // Final flare: the galaxy gathers to one point of light, which fades.
    const fl = prog(f, T.collapse + 10, T.END);
    if (fl > 0) {
      const k = Math.sin(fl * Math.PI);
      const g = ctx.createRadialGradient(cx, gy, 0, cx, gy, 260 * u * (0.4 + fl));
      g.addColorStop(0, `rgba(255,250,238,${0.95 * k})`);
      g.addColorStop(0.2, `rgba(255,228,176,${0.45 * k})`);
      g.addColorStop(1, "rgba(216,181,106,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // Anamorphic streak through the point.
      const s = ctx.createLinearGradient(0, gy, W, gy);
      s.addColorStop(0, "rgba(200,215,255,0)");
      s.addColorStop(0.5, `rgba(235,240,255,${0.7 * k})`);
      s.addColorStop(1, "rgba(200,215,255,0)");
      ctx.fillStyle = s;
      ctx.fillRect(0, gy - 1.2 * u, W, 2.4 * u);
    }
    ctx.globalCompositeOperation = "source-over";
  });

  /* -------- the template grid -------- */
  const box = 300 * u;
  const cell = 104 * u;
  const pitch = 140 * u;
  const cols = Math.ceil(W / pitch / 2) + 2;
  const rows = Math.ceil(H / pitch / 2) + 2;
  const fly = 1 + ease.in(open) * 7;
  const cells: React.ReactNode[] = [];
  for (let j = -rows; j <= rows; j++) {
    for (let i = -cols; i <= cols; i++) {
      const x = i * pitch;
      const y = j * pitch;
      if (Math.abs(x) < box / 2 + cell * 0.3 && Math.abs(y) < box / 2 + cell * 0.3) continue;
      const d = Math.hypot(i, j);
      const appear = prog(f, T.gridIn + 4 + d * 4, T.gridIn + 26 + d * 4);
      const dim = 1 - prog(f, T.insideText + 20, T.open) * 0.35;
      const a = appear * dim * (1 - open) * 0.16;
      if (a <= 0.002) continue;
      const s = cell * fly;
      cells.push(
        <rect
          key={`${i}:${j}`}
          x={cx + x * fly - s / 2}
          y={cy + y * fly - s / 2}
          width={s}
          height={s}
          rx={4 * u * fly}
          fill="none"
          stroke={IVORY}
          strokeOpacity={a}
          strokeWidth={1.2 * u}
        />,
      );
    }
  }

  /* -------- the gold box: draws, then its sides fly apart -------- */
  const draw = ease.film(prog(f, T.boxDraw, T.boxDraw + 46));
  const split = ease.film(open);
  const half = box / 2;
  const edgeOpacity = 1 - prog(f, T.open + 20, T.open + 70);
  const glow = 0.35 + 0.25 * Math.sin(f / 18);
  const edge = (key: string, x1: number, y1: number, x2: number, y2: number, dx: number, dy: number, delay: number) => {
    const k = clamp01(draw * 4 - delay);
    return (
      <line
        key={key}
        x1={cx + x1 + dx * split}
        y1={cy + y1 + dy * split}
        x2={cx + x1 + (x2 - x1) * k + dx * split}
        y2={cy + y1 + (y2 - y1) * k + dy * split}
        stroke={GOLD}
        strokeWidth={2 * u}
        strokeLinecap="square"
        opacity={edgeOpacity}
      />
    );
  };
  const far = Math.max(W, H);

  /* -------- invitation icons in orbit -------- */
  const iconIn = ease.out(prog(f, T.icons, T.icons + 50));
  const absorb = ease.in(prog(f, T.absorb, T.collapse + 10));
  const icons = ["calendar", "pin", "note", "letter", "check"] as const;

  /* -------- words -------- */
  const statement = tall ? 96 * u : 112 * u;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <canvas ref={canvas} width={W} height={H} style={{ position: "absolute", inset: 0 }} />

      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={6 * u} />
          </filter>
        </defs>
        {cells}
        {/* Halo behind the gold box */}
        <rect
          x={cx - half}
          y={cy - half}
          width={box}
          height={box}
          fill="none"
          stroke={GOLD}
          strokeWidth={6 * u}
          filter="url(#soft)"
          opacity={draw * glow * (1 - open)}
        />
        {edge("t", -half, -half, half, -half, 0, -far, 0)}
        {edge("r", half, -half, half, half, far, 0, 1)}
        {edge("b", half, half, -half, half, 0, far, 2)}
        {edge("l", -half, half, -half, -half, -far, 0, 3)}

        {icons.map((name, i) => {
          if (iconIn <= 0) return null;
          const ang = (i / icons.length) * Math.PI * 2 - spin * 1.1 + 0.4;
          const rad = R * (0.78 + (i % 2) * 0.22) * (1 - absorb);
          const p = project(rad, ang);
          const o = iconIn * (1 - absorb) * (1 - fadeAll);
          if (o <= 0.01) return null;
          return <Icon key={name} name={name} x={p.x} y={p.y} s={(30 + 6 * (1 - tilt)) * u * (1 - absorb * 0.6)} opacity={o} />;
        })}
      </svg>

      {/* Act 1 caption, inside the box */}
      <Words
        text={["Most ideas stay", "inside the box."]}
        x={cx}
        y={cy}
        size={44 * u}
        family={serif}
        color={IVORY}
        from={T.insideText}
        to={T.open + 8}
        f={f}
        outFrames={10}
      />
      <Words text={["We think outside it."]} x={cx} y={cy} size={statement} family={serif} color={IVORY} from={T.outsideIn} to={T.outsideOut} f={f} big />
      <Words
        text={tall ? ["Beyond templates", "Beyond the ordinary"] : ["Beyond templates · Beyond the ordinary"]}
        x={cx}
        y={tall ? H * 0.82 : H * 0.885}
        size={(tall ? 30 : 26) * u}
        family={sans}
        weight={500}
        color={GOLD}
        tracking={tall ? 0.42 : 0.3}
        upper
        from={T.whisper}
        to={T.rightPlace + 10}
        f={f}
      />
      <Words
        text={tall ? ["You’re in the", "right place."] : ["You’re in the right place."]}
        x={cx}
        y={tall ? H * 0.16 : H * 0.14}
        size={statement}
        family={serif}
        color={IVORY}
        from={T.rightPlace}
        to={T.flare + 10}
        f={f}
        big
      />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */

const Words: React.FC<{
  text: string[];
  x: number;
  y: number;
  size: number;
  family: string;
  color: string;
  from: number;
  to: number;
  f: number;
  weight?: number;
  tracking?: number;
  upper?: boolean;
  big?: boolean;
  outFrames?: number;
}> = ({ text, x, y, size, family, color, from, to, f, weight = 400, tracking = -0.012, upper, big, outFrames = 24 }) => {
  if (f < from || f > to) return null;
  const inK = ease.outQuint(prog(f, from, from + 34));
  const outK = ease.in(prog(f, to - outFrames, to));
  const o = inK * (1 - outK);
  const blur = (1 - inK) * 14 + outK * 8;
  const scale = big ? 1.05 - 0.05 * inK - 0.02 * outK : 1;
  const track = tracking + (1 - inK) * 0.06;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${scale})`,
        width: "92%",
        textAlign: "center",
        fontFamily: family,
        fontWeight: weight,
        fontSize: size,
        lineHeight: upper ? 1.9 : 1.08,
        letterSpacing: `${track}em`,
        textTransform: upper ? "uppercase" : undefined,
        color,
        opacity: o,
        filter: `blur(${blur}px)`,
        textShadow: big ? "0 4px 40px rgba(0,0,0,0.85)" : undefined,
      }}
    >
      {text.map((t) => (
        <div key={t}>{t}</div>
      ))}
    </div>
  );
};

/** Thin-line invitation glyphs: the date, the venue, the music, the card, the RSVP. */
const Icon: React.FC<{ name: "calendar" | "pin" | "note" | "letter" | "check"; x: number; y: number; s: number; opacity: number }> = ({
  name,
  x,
  y,
  s,
  opacity,
}) => {
  const k = s / 24;
  const paths: Record<typeof name, string> = {
    calendar: "M5 7h14v12H5zM5 10.5h14M9 5v4M15 5v4",
    pin: "M12 20s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10zM12 12.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z",
    note: "M9 17V6l9-2v11M9 17a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0zM18 15a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0z",
    letter: "M4 7h16v11H4zM4 7l8 6 8-6",
    check: "M6 12.5l4 4 8-9",
  };
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <circle r={s * 0.95} fill="rgba(8,8,12,0.78)" stroke={GOLD} strokeOpacity={0.55} strokeWidth={1.2} />
      <path d={paths[name]} transform={`scale(${k}) translate(-12 -12)`} fill="none" stroke={IVORY} strokeWidth={1.5 / k} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};
