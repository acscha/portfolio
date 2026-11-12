// The hero: a spinning cluster of 0s, 1s and data symbols (messy data) that streams onto a dotted line,
// one digit per dot. The dotted line runs off the right edge and down the page, where it
// becomes the road with the city stops (drawn by src/main.js as you scroll).
//
// The cluster is the default drawing, so it shows with no JavaScript and with reduced
// motion (standing still, with the dotted line leading away from it). main.js spins it
// and sends the digits onto the line when motion is allowed.
//
// Three layouts, chosen by CSS: "w" (1100px and up), "d" (640 to 1099px), "m" (phones).
const LAYOUT = {
  w: { W: 1100, H: 300, n: 520, ball: { cx: 470, cy: 146, r: 138 }, font: 12 },
  d: { W: 700, H: 290, n: 400, ball: { cx: 330, cy: 142, r: 126 }, font: 11.5 },
  m: { W: 340, H: 260, n: 260, ball: { cx: 178, cy: 128, r: 104 }, font: 11 },
};
export const TILT = 0.38;
// the symbols: mostly 0s and 1s, with some brackets and operators, like raw data
export const GLYPHS = "0101010101{}[]<>#%/=:+"; // the cluster leans toward you a little (radians, around the x axis)
const r1 = (n) => Math.round(n * 10) / 10;
const esc = (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] || c;
const r3 = (n) => Math.round(n * 1000) / 1000;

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

// Where a digit sits on screen, from its spot in the cluster (unit sphere) and a spin angle.
// main.js uses the same maths (keep the two in step).
export function place(p, B, spin) {
  const c = Math.cos(spin), s = Math.sin(spin);
  const x = p.x * c + p.z * s, z0 = -p.x * s + p.z * c;
  const y = p.y * Math.cos(TILT) - z0 * Math.sin(TILT), z = p.y * Math.sin(TILT) + z0 * Math.cos(TILT);
  return { x: B.cx + B.r * x, y: B.cy + B.r * y, z }; // z: -1 (back) to 1 (front)
}

export function renderThread() {
  const svgs = Object.entries(LAYOUT).map(([v, L]) => {
    const { W, H, ball: B } = L;
    const y = B.cy, S = { x: 0, y }, R = { x: W - 34, y }, E = { x: W - 26, y: H };
    // the finished line: gently waving, off to the right, then down toward the road
    const string = spline([S, { x: W * 0.26, y: y - 7 }, { x: W * 0.52, y: y + 6 }, { x: W * 0.76, y: y - 4 }, R, E], { x: -60, y }, { x: E.x, y: H + 60 });
    // before the digits land, only the stretch from the cluster onward is there
    const tail = spline([{ x: B.cx + B.r + 14, y }, { x: W * 0.76, y: y - 4 }, R, E], { x: B.cx, y }, { x: E.x, y: H + 60 });

    // the cluster: digits scattered through a ball (not just its surface), from a fixed seed
    let seed = 1101;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const bits = Array.from({ length: L.n }, (_, i) => {
      const k = (i + 0.5) / L.n, phi = Math.acos(1 - 2 * k), th = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 0.74 + 0.26 * rnd(); // a shell, so it reads as a ball rather than a cloud
      const p = { x: rad * Math.sin(phi) * Math.cos(th), y: rad * Math.cos(phi), z: rad * Math.sin(phi) * Math.sin(th) };
      const q = place(p, B, 0), f = (q.z + 1) / 2;
      return `<text class="bit" data-p="${r3(p.x)} ${r3(p.y)} ${r3(p.z)}" transform="translate(${r1(q.x)} ${r1(q.y)}) scale(${r3(0.7 + 0.45 * f)})" opacity="${r3(0.3 + 0.7 * f)}">${esc(GLYPHS[Math.floor(rnd() * GLYPHS.length)])}</text>`;
    }).join("");

    return `<svg class="thread__svg thread__svg--${v}" viewBox="0 0 ${W} ${H}" data-cx="${B.cx}" data-cy="${B.cy}" data-r="${B.r}" aria-hidden="true" focusable="false">
      <defs><mask id="reveal-${v}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${W + 40}" height="${H + 40}"><path class="thread__mask" d="${string}" fill="none" stroke="#fff" stroke-width="14"/></mask></defs>
      <path class="thread__halo thread__tail-halo" d="${tail}"/><path class="thread__tail" d="${tail}"/>
      <g mask="url(#reveal-${v})"><path class="thread__halo thread__road-halo" d="${string}"/><path class="thread__road" d="${string}"/></g>
      <g class="bits" style="font-size:${L.font}px">${bits}</g>
    </svg>`;
  });
  return { html: svgs.join(""), placeholder: false };
}
