// The hero thread: a tangle that pulls straight into the start of the road.
// This file writes the finished state as static SVG (what no-JS and reduced-motion
// visitors see) plus everything src/main.js needs to animate it.
//
// Two layouts, chosen by CSS: "d" (640px and up) and "m" (phones).
// The tangle comes from assets/art/tangle.svg (made by `npm run trace` from your scan).
// Until that file exists a PLACEHOLDER tangle is used: a plain geometric loop, on purpose.
import fs from "node:fs";
import path from "node:path";

const LAYOUT = {
  d: { W: 440, H: 560, N: 600, tangle: { cx: 220, cy: 272, size: 250 }, loops: 6 },
  m: { W: 340, H: 452, N: 300, tangle: { cx: 178, cy: 214, size: 190 }, loops: 3 },
};
const ROT = [-12, 9, -7, 13, -10, 6, -14];
const r1 = (n) => Math.round(n * 10) / 10;

// Catmull-Rom through points, as cubic Beziers. pre/post are phantom points that
// set the direction at each end (here: straight down, so the road meets the page road cleanly).
function spline(pts, pre, post) {
  const P = [pre, ...pts, post], segs = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    segs.push([p1, { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }, p2]);
  }
  const d = `M${r1(pts[0].x)} ${r1(pts[0].y)}` + segs.map(([, a, b, c]) => ` C${r1(a.x)} ${r1(a.y)} ${r1(b.x)} ${r1(b.y)} ${r1(c.x)} ${r1(c.y)}`).join("");
  return { d, segs };
}
function segLen([a, b, c, e]) {
  let L = 0, prev = a;
  for (let i = 1; i <= 48; i++) {
    const t = i / 48, u = 1 - t;
    const p = { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * e.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * e.y };
    L += Math.hypot(p.x - prev.x, p.y - prev.y);
    prev = p;
  }
  return L;
}

// The user's traced tangle, or the placeholder. Returns points in its own box.
function tangleSource(ROOT, v, warnings) {
  const file = path.join(ROOT, "assets/art/tangle.svg");
  if (fs.existsSync(file)) {
    const svg = fs.readFileSync(file, "utf8");
    const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1];
    const d = (svg.match(/<path[^>]*\sd="([^"]+)"/) || [])[1];
    // Only absolute M/L/C/Q/S/T paths (what scripts/trace-tangle.py writes) can be refitted here.
    if (vb && d && /^[MLCQST\d\s.,eE-]+$/.test(d)) {
      const n = d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi).map(Number);
      const pts = [];
      for (let i = 0; i + 1 < n.length; i += 2) pts.push({ x: n[i], y: n[i + 1] });
      const [x, y, w, h] = vb.trim().split(/[\s,]+/).map(Number);
      // straight segments only (the trace script's output): keep as points, so it can be turned around
      return { d: /^[ML\d\s.,eE-]+$/.test(d) ? null : d, box: { x, y, w, h }, pts, placeholder: false };
    }
    warnings.push("assets/art/tangle.svg is not in the expected format (one path, absolute commands). Re-run `npm run trace`. Using the placeholder tangle.");
  } else if (["png", "jpg", "jpeg"].some((e) => fs.existsSync(path.join(ROOT, `assets/art/tangle.${e}`)))) {
    warnings.push("Found your tangle scan but no assets/art/tangle.svg yet. Run `npm run trace` to trace it. Using the placeholder tangle.");
  }
  // PLACEHOLDER TANGLE. A plain spirograph loop, deliberately geometric so nobody
  // mistakes it for a drawing. Replace it with your own scan (see README, "The hero tangle").
  const k = LAYOUT[v].loops, pts = [];
  for (let i = 0; i <= 420; i++) {
    const t = (i / 420) * Math.PI * 2.15 + 0.4;
    pts.push({ x: 100 + 58 * Math.cos(t) + 40 * Math.cos(k * t), y: 100 + 58 * Math.sin(t) - 40 * Math.sin(k * t) });
  }
  return { box: { x: 0, y: 0, w: 200, h: 200 }, pts, placeholder: true };
}

export function renderThread({ ROOT, stops, isPh, yearLabel, esc, warnings }) {
  let placeholder = false;
  const svgs = Object.entries(LAYOUT).map(([v, L]) => {
    const { W, H, tangle: T } = L;
    const desk = v === "d";
    // the road: in at the top, a bend for every stop, out at the bottom toward the rest of the page
    const x0 = desk ? W / 2 : 22, A = desk ? 72 : 7;
    const S = { x: x0, y: 0 }, E = { x: x0, y: H };
    const gap = (H - (desk ? 80 : 60)) / (stops.length - 1);
    const knots = stops.map((_, i) => ({ x: x0 + (desk ? (i % 2 ? A : -A) : i % 2 ? A : -A * 0.6), y: (desk ? 40 : 30) + i * gap }));
    const road = spline([S, ...knots, E], { x: x0, y: -60 }, { x: x0, y: H + 60 });
    const lens = road.segs.map(segLen), total = lens.reduce((a, b) => a + b, 0);

    // the tangle, fitted into its square, with loose ends tied to the road's two ends
    const src = tangleSource(ROOT, v, warnings);
    placeholder ||= src.placeholder;
    const s = T.size / Math.max(src.box.w, src.box.h);
    const fit = (p) => ({ x: r1(T.cx + (p.x - src.box.x - src.box.w / 2) * s), y: r1(T.cy + (p.y - src.box.y - src.box.h / 2) * s) });
    let tangle;
    if (src.d) {
      // refit each number pair, keeping the command letters in order
      const cmds = src.d.match(/[MLCQST][^MLCQST]*/g);
      let pi = 0;
      tangle = cmds
        .map((c) => {
          const nums = c.slice(1).match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
          const out = [];
          for (let j = 0; j + 1 < nums.length; j += 2) { const p = fit(src.pts[pi++]); out.push(`${p.x} ${p.y}`); }
          return c[0] + out.join(" ");
        })
        .join(" ")
        .replace(/^M/, "L");
    } else {
      // tie the top loose end to whichever end of the scribble is nearer, so the thread doesn't cut across it
      let tp = src.pts.map(fit);
      const dist = (p) => Math.hypot(p.x - S.x, p.y - S.y);
      if (dist(tp[tp.length - 1]) < dist(tp[0])) tp = tp.reverse();
      tangle = "L" + tp.map((p) => `${p.x} ${p.y}`).join(" L");
    }
    const tangleD = `M${S.x} ${S.y} ${tangle} L${E.x} ${E.y}`;

    // signs: city, and years only when both ends are known
    let at = 0;
    const signs = stops
      .map((st, i) => {
        at += lens[i];
        const k = knots[i];
        const yrs = isPh(st.from) || isPh(st.to) ? "" : `${yearLabel(st.from)} to ${yearLabel(st.to)}`;
        const w = Math.round(Math.max(st.city.length * 6.6, yrs.length * 5.7) + 12), h = yrs ? 31 : 19;
        const left = desk && i % 2 === 0;
        const dx = left ? -16 - w : 16, dy = -h / 2;
        // where the label floats before the road settles (relative to the stop)
        const showFloat = desk || i % 2 === 0;
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / stops.length + 0.35;
        const R = T.size * (desk ? 0.6 : 0.56);
        let fx = T.cx + R * Math.cos(ang) - w / 2, fy = T.cy + R * Math.sin(ang);
        fx = Math.min(Math.max(fx, 4), W - w - 4);
        fy = Math.min(Math.max(fy, 8), H - 24);
        const f = showFloat ? { x: r1(fx - k.x), y: r1(fy - k.y), r: ROT[i % ROT.length], o: 0.38 } : { x: dx, y: dy, r: 0, o: 0 };
        return `<g class="sign-s" data-at="${(at / total).toFixed(4)}" transform="translate(${r1(k.x)} ${r1(k.y)})">
        <path class="sign-s__post" d="M0 0 H${left ? -16 : 16}"/><circle class="sign-s__dot" r="3.4"/>
        <g class="sign-s__label" transform="translate(${r1(dx)} ${r1(dy)})" data-x="${r1(dx)}" data-y="${r1(dy)}" style="--fx:${f.x}px;--fy:${f.y}px;--fr:${f.r}deg;--fo:${f.o}">
          <rect class="sign-s__plate" width="${w}" height="${h}" rx="2"/><text class="sign-s__city" x="6" y="13">${esc(st.city)}</text>${yrs ? `<text class="sign-s__yrs" x="6" y="25.5">${yrs}</text>` : ""}
        </g>
      </g>`;
      })
      .join("");
    return `<svg class="thread__svg thread__svg--${v}" viewBox="0 0 ${W} ${H}" data-n="${L.N}" aria-hidden="true" focusable="false">
      <path class="thread__tangle-halo" d="${tangleD}"/><path class="thread__tangle" d="${tangleD}"/>
      <path class="thread__halo" d="${road.d}"/><path class="thread__road" d="${road.d}"/>
      <circle class="thread__knot" cx="${S.x}" cy="${S.y}" r="2.6"/>
      ${signs}
    </svg>`;
  });
  return { html: svgs.join(""), placeholder };
}
