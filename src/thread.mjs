// The hero thread: a wavy lead-in, a tangle, a straight tail. It pulls straight into
// the start of the road, with a stop for every place. This file writes the finished state
// as static SVG (what no-JS and reduced-motion visitors see) plus the tangle that
// src/main.js animates from.
//
// Three layouts, chosen by CSS: "w" (1100px and up, one row), "d" (640 to 1099px,
// two rows) and "m" (phones, two rows).
// The tangle comes from assets/art/tangle.svg (made by `npm run trace` from your scan).
// Until that file exists a PLACEHOLDER tangle is generated here. It is marked on the page.
import fs from "node:fs";
import path from "node:path";

const LAYOUT = {
  w: { W: 1100, H: 290, N: 700, rows: 1, ball: { cx: 470, cy: 140, size: 230 }, loops: 17, float: 7 },
  d: { W: 620, H: 350, N: 520, rows: 2, ball: { cx: 330, cy: 175, size: 220 }, loops: 20, float: 7 },
  m: { W: 340, H: 316, N: 380, rows: 2, ball: { cx: 200, cy: 158, size: 176 }, loops: 14, float: 4 },
};
const ROT = [-12, 9, -7, 13, -10, 6, -14];
const r1 = (n) => Math.round(n * 10) / 10;

// Catmull-Rom through points, as cubic Beziers. pre/post are phantom points that set the
// direction at each end: in from the left, out straight down to meet the page road.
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

// PLACEHOLDER TANGLE: overlapping loops that drift in size and center, generated from a
// fixed seed. It stands in until your own scan is traced; the page marks it as a placeholder.
function placeholderBall(loops) {
  let s = 20261109;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts = [];
  let a = 0, dir = 1, cx = 100, cy = 100, r = 50, tx = 100, ty = 100, tr = 50, sq = 0.8, rot = 0, tq = 0.8;
  for (let i = 0; i <= loops * 70; i++) {
    if (i % 26 === 0) {
      // every so often the pen picks a new loop size, centre and slant, and now and then turns back
      tx = 100 + (rnd() - 0.5) * 80; ty = 100 + (rnd() - 0.5) * 80; tr = 16 + rnd() * 70; tq = 0.45 + rnd() * 0.7; rot = rnd() * Math.PI;
      if (rnd() < 0.22) dir = -dir;
    }
    cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08; r += (tr - r) * 0.1; sq += (tq - sq) * 0.1;
    a += dir * (0.1 + rnd() * 0.14);
    const ex = r * Math.cos(a), ey = r * sq * Math.sin(a);
    pts.push({ x: cx + ex * Math.cos(rot) - ey * Math.sin(rot), y: cy + ex * Math.sin(rot) + ey * Math.cos(rot) });
  }
  // keep it inside a rough ball
  return pts.map((p) => { const dx = p.x - 100, dy = p.y - 100, d = Math.hypot(dx, dy), m = d > 82 ? 82 / d : 1; return { x: 100 + dx * m, y: 100 + dy * m }; });
}

// The user's traced tangle, or the placeholder. Returns points and their bounding box.
function tangleSource(ROOT, L, warnings) {
  const file = path.join(ROOT, "assets/art/tangle.svg");
  let pts = null, placeholder = false;
  if (fs.existsSync(file)) {
    const svg = fs.readFileSync(file, "utf8");
    const d = (svg.match(/<path[^>]*\sd="([^"]+)"/) || [])[1];
    // straight segments with absolute coordinates: what scripts/trace-tangle.py writes
    if (d && /^[ML\d\s.,eE-]+$/.test(d)) {
      const n = d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi).map(Number);
      pts = [];
      for (let i = 0; i + 1 < n.length; i += 2) pts.push({ x: n[i], y: n[i + 1] });
    } else warnings.push("assets/art/tangle.svg is not in the expected format. Re-run `npm run trace`. Using the placeholder tangle.");
  } else if (["png", "jpg", "jpeg"].some((e) => fs.existsSync(path.join(ROOT, `assets/art/tangle.${e}`)))) {
    warnings.push("Found your tangle scan but no assets/art/tangle.svg yet. Run `npm run trace`. Using the placeholder tangle.");
  }
  if (!pts) { pts = placeholderBall(L.loops); placeholder = true; }
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  return { pts, box, placeholder };
}

// Where the stops sit on the finished road: one row, or two rows that snake back.
function stopKnots(v, L, n) {
  const { W, H } = L, amp = v === "m" ? 22 : 28;
  if (L.rows === 1) {
    const y = L.ball.cy, x0 = 120, step = (W - 260) / (n - 1);
    const stops = Array.from({ length: n }, (_, i) => ({ x: x0 + i * step, y: y + (i % 2 ? amp : -amp), ry: y }));
    return { S: { x: 0, y }, stops, turns: [{ x: W - 34, y: y + 34 }], E: { x: W - 30, y: H } };
  }
  const top = Math.ceil(n / 2), y1 = v === "m" ? 78 : 92, y2 = v === "m" ? 236 : 262;
  const xa = v === "m" ? 40 : 70, xb = W - (v === "m" ? 44 : 70);
  const stops = Array.from({ length: n }, (_, i) => {
    if (i < top) return { x: xa + (i * (xb - xa)) / (top - 1), y: y1 + (i % 2 ? amp : -amp), ry: y1 };
    const k = i - top, m = n - top;
    return { x: xb - 30 - (k * (xb - 30 - xa - 20)) / Math.max(1, m - 1), y: y2 + (i % 2 ? amp : -amp), ry: y2 };
  });
  return { S: { x: 0, y: y1 }, stops, turns: [{ x: W - 12, y: (y1 + y2) / 2 }], turnAfter: top - 1, E: { x: 26, y: H } };
}

export function renderThread({ ROOT, stops, isPh, yearLabel, esc, warnings }) {
  let placeholder = false;
  const svgs = Object.entries(LAYOUT).map(([v, L]) => {
    const { W, H, ball: B } = L;
    const k = stopKnots(v, L, stops.length);
    // the finished road
    const pts = [k.S];
    k.stops.forEach((p, i) => { pts.push(p); if (k.turnAfter === i) pts.push(...k.turns); });
    if (L.rows === 1) pts.push(...k.turns);
    pts.push(k.E);
    const road = spline(pts, { x: k.S.x - 60, y: k.S.y }, { x: k.E.x, y: k.E.y + 60 });
    const lens = road.segs.map(segLen), total = lens.reduce((a, b) => a + b, 0);
    const stopAt = [];
    let acc = 0;
    pts.forEach((p, i) => { if (i) acc += lens[i - 1]; const j = k.stops.indexOf(p); if (j >= 0) stopAt[j] = acc / total; });

    // the tangle: wavy lead-in from the left edge, the ball, then a straight tail to the exit
    const src = tangleSource(ROOT, L, warnings);
    placeholder ||= src.placeholder;
    const s = B.size / Math.max(src.box.w, src.box.h);
    let ball = src.pts.map((p) => ({ x: B.cx + (p.x - src.box.x - src.box.w / 2) * s, y: B.cy + (p.y - src.box.y - src.box.h / 2) * s }));
    if (ball[ball.length - 1].x < ball[0].x) ball = ball.reverse(); // the lead-in enters on the left
    const lead = [];
    const bx = ball[0].x - 6, a0 = v === "m" ? 5.5 : 7.5, curls = Math.max(3, Math.round(bx / (2 * Math.PI * a0)));
    for (let i = 0; i <= curls * 24; i++) {
      const t = (i / 24) * Math.PI * 2, u = i / (curls * 24);
      // a looping wave (prolate cycloid) that curls tighter as it nears the ball
      const a = bx / (curls * Math.PI * 2), b = a * (1.7 + 0.9 * u);
      lead.push({ x: a * t - b * Math.sin(t) * (0.6 + 0.4 * u), y: k.S.y + b * 1.5 * Math.cos(t + Math.PI) + b * 1.5 * (1 - u) * 0 + (ball[0].y - k.S.y) * u * u });
    }
    const tail = L.rows === 1 ? [{ x: k.E.x, y: B.cy }, k.E] : [k.E];
    const tangleD = "M" + [...lead, ...ball, ...tail].map((p) => `${r1(p.x)} ${r1(p.y)}`).join(" L");

    // signs: city, and years only when both ends are known
    const signs = stops
      .map((st, i) => {
        const p = k.stops[i];
        const yrs = isPh(st.from) || isPh(st.to) ? "" : `${yearLabel(st.from)} to ${yearLabel(st.to)}`;
        const w = Math.round(Math.max(st.city.length * 6.6, yrs.length * 5.7) + 12), h = yrs ? 31 : 19;
        const up = p.y < p.ry; // a stop on a crest gets its sign above the road, in a dip below
        const dx = Math.min(Math.max(-w / 2, 3 - p.x), W - 3 - w - p.x), dy = up ? -12 - h : 12;
        // where the label floats before the road settles (relative to the stop)
        const show = L.float >= stops.length || i % 2 === 0; // phones float only some labels
        const ang = -Math.PI / 2 + (i * 2 * Math.PI) / stops.length + 0.35;
        const R = B.size * 0.62;
        let fx = B.cx + R * 1.25 * Math.cos(ang) - w / 2, fy = B.cy + R * 0.82 * Math.sin(ang) - 8;
        fx = Math.min(Math.max(fx, 4), W - w - 4);
        fy = Math.min(Math.max(fy, 4), H - 24);
        const f = show ? { x: r1(fx - p.x), y: r1(fy - p.y), r: ROT[i % ROT.length], o: 0.4 } : { x: r1(dx), y: r1(dy), r: 0, o: 0 };
        return `<g class="sign-s" data-at="${stopAt[i].toFixed(4)}" transform="translate(${r1(p.x)} ${r1(p.y)})">
        <path class="sign-s__post" d="M0 ${up ? -3 : 3} V${up ? -12 : 12}"/><circle class="sign-s__dot" r="3.4"/>
        <g class="sign-s__label" transform="translate(${r1(dx)} ${r1(dy)})" data-x="${r1(dx)}" data-y="${r1(dy)}" style="--fx:${f.x}px;--fy:${f.y}px;--fr:${f.r}deg;--fo:${f.o}">
          <rect class="sign-s__plate" width="${w}" height="${h}" rx="2"/><text class="sign-s__city" x="6" y="13">${esc(st.city)}</text>${yrs ? `<text class="sign-s__yrs" x="6" y="25.5">${yrs}</text>` : ""}
        </g>
      </g>`;
      })
      .join("");
    return `<svg class="thread__svg thread__svg--${v}" viewBox="0 0 ${W} ${H}" data-n="${L.N}" aria-hidden="true" focusable="false">
      <path class="thread__tangle-halo" d="${tangleD}"/><path class="thread__tangle" d="${tangleD}"/>
      <path class="thread__halo" d="${road.d}"/><path class="thread__road" d="${road.d}"/>
      <circle class="thread__knot" cx="${k.S.x}" cy="${k.S.y}" r="2.6"/>
      ${signs}
    </svg>`;
  });
  return { html: svgs.join(""), placeholder };
}
