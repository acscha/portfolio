// The hero thread. It opens as a tangle (a curly lead-in, a scribble ball, a tail) and pulls
// out into a single red string. The string runs off the right edge and down the page,
// where it becomes the road with the city stops (drawn by src/main.js as you scroll).
//
// The tangle is the default drawing, so it shows with no JavaScript and with reduced motion.
// main.js animates it into the string when motion is allowed.
//
// Three layouts, chosen by CSS: "w" (1100px and up), "d" (640 to 1099px), "m" (phones).
// The tangle comes from assets/art/tangle.svg (made by `npm run trace` from your scan).
// Until that file exists a PLACEHOLDER tangle is generated here. It is marked on the page.
import fs from "node:fs";
import path from "node:path";

const LAYOUT = {
  w: { W: 1100, H: 250, N: 700, ball: { cx: 470, cy: 118, size: 220 }, loops: 17, curl: 7.5 },
  d: { W: 700, H: 250, N: 520, ball: { cx: 330, cy: 118, size: 200 }, loops: 15, curl: 6.5 },
  m: { W: 340, H: 230, N: 380, ball: { cx: 182, cy: 108, size: 170 }, loops: 12, curl: 5.5 },
};
const r1 = (n) => Math.round(n * 10) / 10;

// Catmull-Rom through points, as cubic Beziers. pre/post are phantom points that set the
// direction at each end: in from the left, out straight down to meet the road below.
function spline(pts, pre, post) {
  const P = [pre, ...pts, post];
  let d = `M${r1(pts[0].x)} ${r1(pts[0].y)}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    d += ` C${r1(p1.x + (p2.x - p0.x) / 6)} ${r1(p1.y + (p2.y - p0.y) / 6)} ${r1(p2.x - (p3.x - p1.x) / 6)} ${r1(p2.y - (p3.y - p1.y) / 6)} ${r1(p2.x)} ${r1(p2.y)}`;
  }
  return d;
}

// PLACEHOLDER TANGLE: overlapping loops that drift in size, centre and slant, from a fixed
// seed. It stands in until your own scan is traced; the page marks it as a placeholder.
function placeholderBall(loops) {
  let s = 20261109;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts = [];
  let a = 0, dir = 1, cx = 100, cy = 100, r = 50, tx = 100, ty = 100, tr = 50, sq = 0.8, rot = 0, tq = 0.8;
  for (let i = 0; i <= loops * 70; i++) {
    if (i % 26 === 0) {
      tx = 100 + (rnd() - 0.5) * 80; ty = 100 + (rnd() - 0.5) * 80; tr = 16 + rnd() * 70; tq = 0.45 + rnd() * 0.7; rot = rnd() * Math.PI;
      if (rnd() < 0.22) dir = -dir;
    }
    cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08; r += (tr - r) * 0.1; sq += (tq - sq) * 0.1;
    a += dir * (0.1 + rnd() * 0.14);
    const ex = r * Math.cos(a), ey = r * sq * Math.sin(a);
    pts.push({ x: cx + ex * Math.cos(rot) - ey * Math.sin(rot), y: cy + ex * Math.sin(rot) + ey * Math.cos(rot) });
  }
  return pts.map((p) => { const dx = p.x - 100, dy = p.y - 100, d = Math.hypot(dx, dy), m = d > 82 ? 82 / d : 1; return { x: 100 + dx * m, y: 100 + dy * m }; });
}

// The user's traced tangle, or the placeholder, with its bounding box.
function tangleSource(ROOT, L, warnings) {
  const file = path.join(ROOT, "assets/art/tangle.svg");
  let pts = null, placeholder = false;
  if (fs.existsSync(file)) {
    const d = (fs.readFileSync(file, "utf8").match(/<path[^>]*\sd="([^"]+)"/) || [])[1];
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

export function renderThread({ ROOT, warnings }) {
  let placeholder = false;
  const svgs = Object.entries(LAYOUT).map(([v, L]) => {
    const { W, H, ball: B } = L;
    const y = B.cy, S = { x: 0, y }, R = { x: W - 34, y }, E = { x: W - 26, y: H };

    // the string: one gently waving line, off to the right, then down toward the road
    const string = spline([S, { x: W * 0.26, y: y - 7 }, { x: W * 0.52, y: y + 6 }, { x: W * 0.76, y: y - 4 }, R, E], { x: -60, y }, { x: E.x, y: H + 60 });

    // the tangle: curly lead-in from the left edge, the ball, a straight tail to the same exit
    const src = tangleSource(ROOT, L, warnings);
    placeholder ||= src.placeholder;
    const s = B.size / Math.max(src.box.w, src.box.h);
    let ball = src.pts.map((p) => ({ x: B.cx + (p.x - src.box.x - src.box.w / 2) * s, y: B.cy + (p.y - src.box.y - src.box.h / 2) * s }));
    if (ball[ball.length - 1].x < ball[0].x) ball = ball.reverse(); // the lead-in enters on the left
    const lead = [];
    const bx = ball[0].x - 6, curls = Math.max(3, Math.round(bx / (2 * Math.PI * L.curl)));
    for (let i = 0; i <= curls * 40; i++) {
      const t = (i / 40) * Math.PI * 2, u = i / (curls * 40);
      // a looping wave (prolate cycloid: b > a makes real loops) that grows as it nears the ball
      const a = bx / (curls * Math.PI * 2), b = a * (1.5 + 0.8 * u);
      lead.push({ x: a * t - b * Math.sin(t), y: y - b * 1.3 * Math.cos(t) + b * 1.3 + (ball[0].y - y) * u * u });
    }
    const tangle = "M" + [...lead, ...ball, { x: R.x - 14, y: R.y }, { x: R.x + 4, y: R.y + 6 }, { x: E.x, y: R.y + 28 }, E].map((p) => `${r1(p.x)} ${r1(p.y)}`).join(" L");

    return `<svg class="thread__svg thread__svg--${v}" viewBox="0 0 ${W} ${H}" data-n="${L.N}" aria-hidden="true" focusable="false">
      <path class="thread__tangle-halo" d="${tangle}"/><path class="thread__tangle" d="${tangle}"/>
      <path class="thread__halo" d="${string}"/><path class="thread__road" d="${string}"/>
      <circle class="thread__knot" cx="${S.x}" cy="${S.y}" r="2.6"/>
    </svg>`;
  });
  return { html: svgs.join(""), placeholder };
}
