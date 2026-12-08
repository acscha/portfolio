// Static site build. No dependencies: node build.mjs
// Reads content/*.json and content/*.md, fetches the Substack RSS, writes dist/.
import fs from "node:fs";
import path from "node:path";
import { SKYLINES, GROUND, GROUND_DOTS, HEART } from "./src/skylines.mjs";
import { renderThread } from "./src/thread.mjs";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const DIST = path.join(ROOT, "dist");
const NOW = new Date();
const warnings = [];

const readJSON = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const site = readJSON("content/site.json");
const road = readJSON("content/road.json");

// ---------- helpers ----------
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const isPh = (v) => v == null || v === "" || /\[[^\]]+\]/.test(String(v));
// Escape, then highlight any [PLACEHOLDER] so gaps are impossible to miss.
const ph = (s = "") => esc(s).replace(/\[([^\]\n]{2,160})\]/g, '<mark class="ph">[$1]</mark>');
const fmtInt = (n) => Math.round(n).toLocaleString("en-US");
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

function inline(s) {
  let out = esc(s);
  out = out.replace(/\[([^\]]+)\]\((https?:[^)\s]+|\/[^)\s]*|#[^)\s]*)\)/g, '<a href="$2">$1</a>');
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\[([^\]\n]{2,160})\](?!\()/g, '<mark class="ph">[$1]</mark>');
  return out;
}

function markdown(src) {
  src = src.replace(/<!--[\s\S]*?-->/g, "").trim();
  return src
    .split(/\n\s*\n/)
    .map((block) => {
      const b = block.trim();
      if (!b) return "";
      const h = b.match(/^(#{2,4})\s+(.*)$/);
      if (h) return `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`;
      if (/^[-*]\s/.test(b))
        return `<ul>${b.split(/\n/).map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ""))}</li>`).join("")}</ul>`;
      return `<p>${inline(b.replace(/\n/g, " "))}</p>`;
    })
    .join("\n");
}

function frontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([\w-]+):\s?(.*)$/);
    if (kv) data[kv[1]] = kv[2].trim();
  }
  return { data, body: m[2] };
}

// "2016-09" -> fractional year. "present" -> today. Placeholder -> null.
function toYear(v) {
  if (v === "present") return NOW.getFullYear() + NOW.getMonth() / 12;
  const m = String(v || "").match(/^(\d{4})(?:-(\d{1,2}))?$/);
  if (!m) return null;
  return Number(m[1]) + (m[2] ? (Number(m[2]) - 1) / 12 : 0);
}
const yearLabel = (v) => (v === "present" ? "present" : toYear(v) == null ? v || "[ADD]" : String(v).slice(0, 4));
const span = (from, to) => `${yearLabel(from)} to ${yearLabel(to)}`;
function duration(from, to) {
  const a = toYear(from), b = toYear(to);
  if (a == null || b == null) return null;
  return Math.max(0, b - a);
}

// Great-circle distance, mean Earth radius 6,371 km.
function haversine(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Look for user artwork: assets/art/<name>.(webp|png|jpg|jpeg|svg|gif)
function art(name) {
  for (const ext of ["webp", "png", "jpg", "jpeg", "svg", "gif"]) {
    const rel = `assets/art/${name}.${ext}`;
    if (fs.existsSync(path.join(ROOT, rel))) return rel;
  }
  return null;
}
function artSlot(name, label, cls, prefix) {
  const file = art(name);
  if (file) return `<img class="art ${cls}" src="${prefix}${file}" alt="" loading="lazy" decoding="async">`;
  return ""; // no drawing yet: leave the space empty rather than show a box (assets/art/README.md lists the names)
}

// ---------- road data ----------
const stops = road.stops;
const allRoles = stops.flatMap((s) => s.roles || []);
const legs = stops.slice(1).map((s, i) => {
  const prev = stops[i];
  return { from: prev, to: s, km: haversine(prev, s), yrs: duration(prev.from, prev.to) };
});
const totalKm = legs.reduce((t, l) => t + l.km, 0);

// Bends follow real changes: compare the previous role (anywhere earlier) with this stop's first role.
let lastRole = null;
const shifts = stops.map((s) => {
  const first = (s.roles || [])[0];
  let changes = [];
  if (first && lastRole) {
    if (first.type !== lastRole.type) changes.push(["type", lastRole.type, first.type]);
    if (first.industry !== lastRole.industry) changes.push(["industry", lastRole.industry, first.industry]);
  }
  if ((s.roles || []).length) lastRole = s.roles[s.roles.length - 1];
  return changes;
});

const stats = [
  [stops.length, "cities"],
  [new Set(stops.map((s) => s.country)).size, "countries"],
  [site.languages.length, "languages"],
  [new Set(allRoles.map((r) => r.type).filter((t) => !isPh(t))).size, "company types"],
  [`${fmtInt(totalKm)} km`, "of road"],
];

// The strip under "The road so far": results from content/road.json if there are any, otherwise the road's own measurements.
const results = (road.results || []).filter((r) => r && r.value);
const statsHtml = results.length
  ? `<dl class="stats stats--results" aria-label="Results along the way">
          ${results.map((r) => `<div><dt>${ph(r.label || "")}${r.note ? ` <span class="stats__note">${ph(r.note)}</span>` : ""}</dt><dd>${ph(r.value)}</dd></div>`).join("")}
        </dl>`
  : `<dl class="stats mono" aria-label="The road, measured">
          ${stats.map(([n, l]) => `<div><dt>${l}</dt><dd>${n}</dd></div>`).join("")}
        </dl>`;

const cvExists = fs.existsSync(path.join(ROOT, site.cvFile));
if (!cvExists) warnings.push(`CV not found at ${site.cvFile}. The Download CV buttons point there.`);

function cvButton(prefix, cls = "btn btn--primary", text = "Download CV") {
  const missing = cvExists ? "" : ` <mark class="ph">[ADD CV PDF]</mark>`;
  return `<a class="${cls}" href="${prefix}${site.cvFile}" download>${text}</a>${missing}`;
}

// ---------- signposts: one board per company, with its logo ----------
const coName = (c) => String(c || "").split(" (")[0].trim();
const coSlug = (c) => coName(c).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// A logo from assets/logos/<company>.svg, drawn in ink; without one, a round badge with the initial.
function logoMark(company, x, y, size) {
  const file = path.join(ROOT, "assets/logos", `${coSlug(company)}.svg`);
  if (fs.existsSync(file)) {
    const svg = fs.readFileSync(file, "utf8");
    const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1] || "0 0 24 24";
    const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<title>[\s\S]*?<\/title>/g, "");
    return `<svg class="post__logo" x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${vb}">${inner}</svg>`;
  }
  const msg = `No logo for ${coName(company)}: add assets/logos/${coSlug(company)}.svg (a round badge shows until then).`;
  if (!isPh(company) && !warnings.includes(msg)) warnings.push(msg);
  const r = size / 2;
  return `<g class="post__badge"><circle cx="${x + r}" cy="${y + r}" r="${r - 0.4}"/><text x="${x + r}" y="${y + r + 0.4}">${esc(coName(company).charAt(0).toUpperCase())}</text></g>`;
}
const POST_W = 150;
// A village signpost on the ground line. side "right": it stands right of the skyline and the
// boards point right (toward the road); "left": the mirror image.
function signpost(companies, side, x0) {
  const pole = side === "right" ? x0 + 12 : x0 + POST_W - 12;
  const dir = side === "right" ? 1 : -1, h = 24;
  const boards = companies.slice(0, 3).map((c, i) => {
    const name = coName(c), y = 8 + i * 30;
    const w = Math.min(POST_W - 24, Math.round(38 + name.length * 7.6));
    const a = pole - dir * 5, b = pole + dir * w; // board runs from just behind the pole to its tip
    const body = `M${a} ${y} H${b} L${b + dir * 9} ${y + h / 2} L${b} ${y + h} H${a} Z`;
    const left = Math.min(a, b) + (dir > 0 ? 6 : 15);
    return `<path class="post__board" d="${body}"/>
      ${logoMark(c, left, y + 4, 16)}<text class="post__name" x="${left + 21}" y="${y + h / 2 + 0.5}">${esc(name)}</text>`;
  });
  // the whole post drops in as one piece once the city has drawn itself (see styles.css)
  return `<g class="post"><path class="post__pole" d="M${pole} 88 V4 M${pole - 3.5} 4 H${pole + 3.5}"/>${boards.join("")}</g>`;
}

// One-line skyline for a stop, with a signpost for the companies there.
// The user's own drawing (assets/art/skyline-<id>.*) wins (and then there is no signpost).
function skyline(s, prefix, side) {
  const own = art(`skyline-${s.id}`);
  if (own) return `<img class="sky" src="${prefix}${own}" alt="" loading="lazy" decoding="async">`;
  const paths = SKYLINES[s.id];
  if (!paths) return "";
  const companies = [...new Set((s.roles || []).map((r) => r.company).filter((c) => c && !isPh(c)))];
  const post = companies.length ? (side === "left" ? "left" : "right") : "";
  const W = 240 + (post ? POST_W : 0), shift = post === "left" ? POST_W : 0;
  const ground = `M3 88 c 5 0 6 -2 11 -2 s 6 2 11 2 H${W - 25} c 5 0 6 -2 11 -2 s 6 2 11 2`;
  const d = [...paths, ...(s.destination ? [HEART] : [])];
  // pathLength="1" lets CSS draw each line on in turn (--i staggers them)
  return `<svg class="sky${post ? " sky--post" : ""}" viewBox="0 0 ${W} 100" style="--n:${d.length + 1}" aria-hidden="true" focusable="false">
    <g transform="translate(${shift} 0)">${d.map((x, i) => `<path d="${x}" pathLength="1" style="--i:${i}"/>`).join("")}</g>
    <path d="${ground}" pathLength="1" style="--i:${d.length}"/>${[3, W - 3].map((x) => `<circle cx="${x}" cy="88" r="1.8"/>`).join("")}
    ${post ? signpost(companies, post, post === "right" ? 240 : 0) : ""}</svg>`;
}

// The full stop, shown in the expanded panel when a city is opened. One <template> per stop.
const yrs = (n) => (n == null ? "" : `${n < 1 ? Math.max(1, Math.round(n * 12)) + " mo" : n.toFixed(1) + " yrs"}`);
function stopPanel(s, i, where, years, prefix) {
  const leg = legs[i - 1];
  const prev = stops[i - 1], next = stops[i + 1];
  const roles = (s.roles || [])
    .map((r) => {
      const list = r.details && r.details.length ? r.details : r.highlights || [];
      return `<section class="panel__role">
        <p class="panel__dates mono">${ph(span(r.from, r.to))}${duration(r.from, r.to) != null ? ` · ${yrs(duration(r.from, r.to))}` : ""}</p>
        <h3 class="panel__title">${ph(r.title)}</h3>
        <p class="panel__co">${ph(r.company)}</p>
        <ul class="tags" aria-label="Company type and industry"><li>${ph(r.type || "[ADD TYPE]")}</li><li>${ph(r.industry || "[ADD INDUSTRY]")}</li></ul>
        ${list.length ? `<ul class="panel__list">${list.map((b) => `<li>${ph(b)}</li>`).join("")}</ul>` : ""}
      </section>`;
    })
    .join("");
  const navBtn = (t, dir) =>
    t ? `<button class="panel__step panel__step--${dir}" type="button" data-stop="${t.id}"><span aria-hidden="true">${dir === "prev" ? "←" : "→"}</span> <span class="hand">${esc(t.city)}</span></button>` : "<span></span>";
  return `<template id="tpl-${s.id}">
    <header class="panel__head">
      ${skyline(s, prefix, "right")}
      <h2 class="panel__place hand" id="stop-panel-title">${esc(s.city)}</h2>
      <p class="panel__meta mono">${esc(where)}</p>
      <p class="panel__years mono">${years}${duration(s.from, s.to) != null ? ` · ${yrs(duration(s.from, s.to))}` : ""}</p>
      ${leg ? `<p class="panel__leg mono">${fmtInt(leg.km)} km from ${esc(leg.from.city)}</p>` : `<p class="panel__leg mono">where the road starts</p>`}
    </header>
    ${roles || `<section class="panel__role"><p class="panel__note">${ph(s.note || "[ADD]")}</p></section>`}
    ${s.destination ? `<p><a class="sign__link" href="#writing" data-close>Read ${esc(site.substack.name)} <span aria-hidden="true">↓</span></a></p>` : ""}
    <nav class="panel__nav" aria-label="Other stops">${navBtn(prev, "prev")}${navBtn(next, "next")}</nav>
  </template>`;
}

// ---------- the village street: a walk-in view of the village's main street ----------
// One-point perspective in the same 240 x 100 box as the skyline, drawn in the same thin pen.
function villageStreet() {
  const VX = 120, r = (n) => Math.round(n * 10) / 10;
  // left wall runs from x 0 to 100, right wall from 240 to 140; f is the height fraction (0 eaves, 1 street)
  const L = (x, f) => { const t = 4 + (x / 100) * 36, b = 98 - (x / 100) * 48; return [r(x), r(t + f * (b - t))]; };
  const R = (x, f) => { const [, y] = L(240 - x, f); return [r(x), y]; };
  const P = (pts) => "M" + pts.map((p) => p.join(" ")).join(" L");
  const d = [];
  // the two rows of houses, and the eaves
  d.push(P([L(0, 0), L(100, 0), L(100, 1), L(0, 1)]).replace(/ L0 98$/, ""));
  d.push(P([R(240, 0), R(140, 0), R(140, 1), R(240, 1)]).replace(/ L240 98$/, ""));
  d.push(P([L(0, -0.04), L(100, -0.04)]) + " " + P([R(240, -0.04), R(140, -0.04)]));
  // the kerbs along the foot of the houses
  d.push(P([L(0, 1), L(100, 1)]) + " " + P([R(240, 1), R(140, 1)]));
  // roof tiles along the eaves
  let tiles = "";
  for (let x = 3; x < 98; x += 4 + x / 30) { const [a, b] = L(x, -0.04), [, c] = L(x, -0.1); tiles += `M${a} ${b} V${c} `; }
  for (let x = 237; x > 142; x -= 4 + (240 - x) / 30) { const [a, b] = R(x, -0.04), [, c] = R(x, -0.1); tiles += `M${a} ${b} V${c} `; }
  d.push(tiles.trim());
  // houses: one vertical per party wall
  [22, 46, 66, 84].forEach((x) => d.push(P([L(x, -0.04), L(x, 1)])));
  [218, 194, 174, 156].forEach((x) => d.push(P([R(x, -0.04), R(x, 1)])));
  // windows with shutters, two floors; doors on the ground floor
  const bays = [[4, 22], [24, 46], [48, 66], [68, 84], [86, 100]];
  const win = (S, a, b, f1, f2) => {
    const w = P([S(a, f1), S(b, f1), S(b, f2), S(a, f2)]) + " Z";
    const m = (a + b) / 2;
    return w + " " + P([S(m, f1), S(m, f2)]); // the shutters meet in the middle
  };
  bays.forEach(([a, b], i) => {
    const w = (b - a) * 0.36, c = (a + b) / 2;
    d.push(win(L, c - w / 2, c + w / 2, 0.14, 0.3));
    d.push(win(L, c - w / 2, c + w / 2, 0.42, 0.58));
    if (i % 2 === 0) d.push(P([L(c - w / 2, 1), L(c - w / 2, 0.72), L(c + w / 2, 0.72), L(c + w / 2, 1)]));
    const rb = [240 - b, 240 - a];
    const rc = (rb[0] + rb[1]) / 2;
    d.push(win(R, rc - w / 2, rc + w / 2, 0.14, 0.3));
    if (i !== 1) d.push(win(R, rc - w / 2, rc + w / 2, 0.42, 0.58));
    if (i % 2 === 1) {
      // an arched doorway
      const [x1, y1] = R(rc - w / 2, 1), [x2, y2] = R(rc + w / 2, 1), [, yt] = R(rc, 0.7);
      d.push(`M${x1} ${y1} V${r(yt + 3)} Q${r(rc)} ${r(yt - 2)} ${x2} ${r(yt + 3)} V${y2}`);
    }
  });
  // a lantern on its bracket, flower pots by the doors
  const [lx, ly] = L(34, 0.5);
  d.push(`M${lx} ${ly} h5 M${r(lx + 5)} ${ly} v2 M${r(lx + 3.5)} ${r(ly + 2)} h3 v3.5 h-3 Z`);
  [[56, 1.6], [91, 1]].forEach(([x, k]) => {
    // a terracotta pot with a round shrub
    const [px, py] = L(x, 1), w = 2.4 * k, h = 3 * k, rr = 2.6 * k;
    d.push(`M${r(px - w)} ${r(py - 0.4)} l${r(0.6 * k)} ${r(-h)} h${r(2 * w - 1.2 * k)} l${r(0.6 * k)} ${r(h)} Z M${r(px)} ${r(py - h - 0.4 - rr)} m ${r(-rr)} 0 a ${rr} ${rr} 0 1 0 ${r(2 * rr)} 0 a ${rr} ${rr} 0 1 0 ${r(-2 * rr)} 0`);
  });
  // the far end: a little square of houses and the bell tower with its iron cage
  d.push(`M100 40 H140 M100 50 H140 M106 40 v10 M112 40 v10 M128 40 v10 M134 40 v10`);
  d.push(`M116 40 V25 h8 V40 M115 25 C115 19, 125 19, 125 25 M120 20 v-4 M118.5 17 h3 M118.5 32 v-3 a1.5 1.5 0 0 1 3 0 v3`);
  // the street: cobbles getting smaller toward the far end
  [[94, 1], [84, 0.78], [75, 0.6], [67, 0.45], [60, 0.32], [55, 0.22]].forEach(([y, k]) => {
    const half = (y - 46) * 2.3;
    let row = "";
    for (let x = VX - half, n = 0; x < VX + half - 6 * k; x += 15 * k, n++) if (n % 3 !== 1) row += `M${r(x)} ${y} h${r(9 * k)} `;
    d.push(row.trim());
  });
  // a plane tree in front on the right
  // trunk and branches
  d.push(`M210 100 C 208 86, 212 76, 206 62 M214 100 C 214 88, 217 78, 213 64 M206 62 C 201 54, 195 48, 188 44 M209 63 C 210 54, 214 48, 220 43 M213 64 C 219 58, 226 55, 234 54`);
  // the canopy: big soft lobes, like the olive tree on the hill
  d.push(`M180 46 c -8 -2 -10 -12 -2 -16 c -2 -10 10 -16 18 -10 c 4 -8 18 -8 22 0 c 8 -4 18 2 16 10 c 8 4 6 16 -4 16 c -2 6 -12 8 -18 4 c -6 4 -16 4 -20 -2 c -4 2 -10 2 -12 -2`);
  return d.filter(Boolean);
}

// ---------- road section ----------
function renderRoad(prefix) {
  const olive = art("olive"), lavender = art("lavender");
  const items = stops
    .map((s, i) => {
      const side = i % 2 === 0 ? "left" : "right";
      const leg = legs[i - 1];
      const changes = shifts[i];
      const legHtml = leg
        ? `<p class="leg mono">
            <span>${fmtInt(leg.km)} km from ${esc(leg.from.city)}</span>
            <span>${leg.yrs == null ? '<mark class="ph">[ADD]</mark> yrs' : `${leg.yrs.toFixed(1)} yrs`} in ${esc(leg.from.city)}</span>
            ${changes.map((c) => `<span>${c[0]}: ${esc(c[1])} → ${esc(c[2])}</span>`).join("")}
          </p>`
        : "";
      const roles = (s.roles || [])
        .map((r, j) => {
          const prevR = s.roles[j - 1];
          const inner = prevR
            ? [["type", prevR.type, r.type], ["industry", prevR.industry, r.industry]]
                .filter((c) => c[1] !== c[2])
                .map((c) => `<p class="role__shift mono">${c[0]}: ${esc(c[1])} → ${esc(c[2])}</p>`)
                .join("")
            : "";
          return `${inner}<div class="role">
            <p class="role__title">${ph(r.title)}</p>
            <p class="role__co">${ph(r.company)} <span class="mono">${span(r.from, r.to)}</span></p>
            <ul class="tags" aria-label="Company type and industry"><li>${ph(r.type || "[ADD TYPE]")}</li><li>${ph(r.industry || "[ADD INDUSTRY]")}</li></ul>
            ${r.headline ? `<p class="role__win">${ph(r.headline)}</p>` : ""}
          </div>`;
        })
        .join("");
      const where = [s.region, s.country].filter(Boolean).join(", ");
      const years = s.to === "present" && isPh(s.from) ? '<mark class="ph">[ADD]</mark> to present' : ph(span(s.from, s.to));
      const nRoles = (s.roles || []).length;
      const cue = nRoles ? `${plural((s.roles || []).reduce((t, r) => t + (r.details || r.highlights || []).length, 0), "detail")}` : "";
      return `<li class="stop stop--${s.kind}${s.destination ? " stop--destination" : ""} stop--${side}" id="stop-${s.id}" data-shift="${changes.length}"${s.walk ? " data-walk" : ""}>
        ${legHtml}
        <div class="stop__body">
          <span class="stop__pin" aria-hidden="true"></span>
          <article class="sign" aria-labelledby="stop-${s.id}-name">
            ${skyline(s, prefix, side === "left" ? "right" : "left")}
            <h3 class="sign__place hand" id="stop-${s.id}-name"><button class="sign__open" type="button" data-stop="${s.id}" aria-haspopup="dialog" aria-controls="stop-panel">${esc(s.city)}</button></h3>
            ${s.destination ? '<p class="sign__flag mono">where the road is now</p>' : ""}
            <p class="sign__where">${esc(where)}</p>
            <p class="sign__years mono">${years}</p>
            ${roles || `<p class="sign__note">${ph(s.note || "[ADD]")}</p>`}
            <p class="sign__cue mono" aria-hidden="true"><span>+</span> open stop${cue ? `, ${cue}` : ""}</p>
            ${s.destination ? `<a class="sign__link" href="#writing">Read ${esc(site.substack.name)} <span aria-hidden="true">↓</span></a>` : ""}
          </article>
        </div>
        ${stopPanel(s, i, where, years, prefix)}
      </li>`;
    })
    .join("\n");

  const ledgerRows = stops
    .flatMap((s, i) => {
      const place = `${s.city}, ${s.country}`;
      if (!(s.roles || []).length)
        return [{ i, place, years: span(s.from, s.to), from: toYear(s.from), role: s.note || "[ADD]", company: "", type: "", industry: "" }];
      return s.roles.map((r) => ({ i, place, years: span(r.from, r.to), from: toYear(r.from), role: r.title, company: r.company, type: r.type, industry: r.industry }));
    })
    .map(
      (r) => `<tr>
        <td class="mono" data-sort="${r.i}">${String(r.i + 1).padStart(2, "0")}</td>
        <td data-sort="${esc(r.place)}">${esc(r.place)}</td>
        <td class="mono" data-sort="${r.from ?? 9999}">${ph(r.years)}</td>
        <td data-sort="${esc(r.role)}">${ph(r.role)}</td>
        <td data-sort="${esc(r.company)}">${ph(r.company) || '<span class="dim">lived here</span>'}</td>
        <td data-sort="${esc(r.type)}">${ph(r.type)}</td>
        <td data-sort="${esc(r.industry)}">${ph(r.industry)}</td>
      </tr>`
    )
    .join("");
  const th = (label, key, extra = "") =>
    `<th scope="col" aria-sort="${extra}"><button type="button" data-sort-col="${key}">${label}<span class="sort-ind" aria-hidden="true"></span></button></th>`;

  return `<section class="section road" id="road" aria-labelledby="road-title">
    <div class="wrap">
      <header class="section__head">
        <p class="eyebrow hand">Stops along the way</p>
        <h2 id="road-title">The road so far</h2>
        <div class="road__tools">
          ${cvButton(prefix, "btn btn--primary", "Download CV (PDF)")}
          <div class="toggle" role="group" aria-label="How to show the road">
            <button type="button" data-view="map" aria-pressed="true">Map view</button>
            <button type="button" data-view="ledger" aria-pressed="false">Ledger view</button>
          </div>
        </div>
        ${statsHtml}
        <p class="survey__key mono">Distances are great-circle, between city centers. Years are time at the earlier stop.</p>
      </header>
    </div>
    <div class="road__map" data-panel="map">
      <div class="survey wrap" data-olive="${olive ? prefix + olive : ""}" data-lavender="${lavender ? prefix + lavender : ""}">
        <svg class="road__svg" aria-hidden="true" focusable="false"></svg>
        <ol class="stops" aria-label="Stops, in order">
          ${items}
        </ol>
      </div>
      <dialog class="panel" id="stop-panel" aria-labelledby="stop-panel-title">
        <button class="panel__close" type="button" data-close aria-label="Close">×</button>
        <div class="panel__body"></div>
      </dialog>
    </div>
    <div class="road__ledger wrap" data-panel="ledger" hidden>
      <div class="ledger__scroll" tabindex="0" role="region" aria-label="Ledger, scrollable">
        <table class="ledger">
          <caption class="visually-hidden">Every stop and role. Select a column header to sort.</caption>
          <thead><tr>${th("#", 0, "ascending")}${th("Place", 1)}${th("Years", 2)}${th("Role", 3)}${th("Company", 4)}${th("Type", 5)}${th("Industry", 6)}</tr></thead>
          <tbody>${ledgerRows}</tbody>
        </table>
      </div>
      <p class="survey__key mono">${fmtInt(totalKm)} km total, ${legs.length} legs, computed from content/road.json.</p>
    </div>
  </section>`;
}

// ---------- projects ----------
const projectsDir = path.join(ROOT, "content/projects");
const allProjects = fs
  .readdirSync(projectsDir)
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map((f) => {
    const { data, body } = frontmatter(fs.readFileSync(path.join(projectsDir, f), "utf8"));
    const slug = f.replace(/\.md$/, "").replace(/^\d+-/, "");
    const list = (v, sep) => (isPh(v) ? [v || "[ADD]"] : String(v).split(sep).map((x) => x.trim()).filter(Boolean));
    if (data.screenshot && !fs.existsSync(path.join(ROOT, data.screenshot))) {
      warnings.push(`Screenshot not found for ${slug}: ${data.screenshot}`);
      data.screenshot = "";
    }
    return {
      ...data,
      slug,
      body,
      tools: list(data.tools, ","),
      flowIn: list(data.flow_in, "|"),
      flowStructure: list(data.flow_structure, "|"),
      flowOut: list(data.flow_out, "|"),
    };
  });

// A project whose name is still a placeholder is a draft: it is left off the site until it has a name.
const projects = allProjects.filter((p) => !isPh(p.title));
allProjects.filter((p) => isPh(p.title)).forEach((p) => warnings.push(`Project "${p.slug}" is hidden until it has a title (content/projects).`));

function linkOrPh(p, cls = "") {
  if (isPh(p.link)) return `<span class="${cls}">${ph(p.link || "[ADD LINK]")}</span>`;
  return `<a class="${cls}" href="${esc(p.link)}" rel="noopener">Open the project <span aria-hidden="true">↗</span></a>`;
}
function screenshot(p, prefix, cls) {
  if (p.screenshot) return `<img class="${cls}" src="${prefix}${esc(p.screenshot)}" alt="Screenshot of ${esc(p.title)}" loading="lazy" decoding="async">`;
  const n = String(projects.indexOf(p) + 1).padStart(2, "0");
  const clean = (xs) => xs.filter((x) => !isPh(x));
  const ins = clean(p.flowIn), outs = clean(p.flowOut);
  return `<div class="${cls} plate" aria-hidden="true">
      <span class="plate__fig mono">fig. ${n}</span>
      <span class="plate__flow mono">${ins.length && outs.length ? `<span>${ins.map(esc).join("<br>")}</span><span class="plate__arrow">→</span><span>${outs.map(esc).join("<br>")}</span>` : ""}</span>
    </div>`;
}

function renderProjects(prefix) {
  const cards = projects
    .map(
      (p) => `<li class="card">
        ${artSlot("corner", "corner doodle", "card__corner", prefix)}
        ${screenshot(p, prefix, "card__shot")}
        <h3 class="card__title"><a href="${prefix}projects/${p.slug}/">${ph(p.title)}</a></h3>
        <p class="card__summary">${ph(p.summary)}</p>
        <dl class="card__facts">
          <div><dt class="mono">problem</dt><dd>${ph(p.problem)}</dd></div>
          <div><dt class="mono">tools</dt><dd><ul class="tags">${p.tools.map((t) => `<li>${ph(t)}</li>`).join("")}</ul></dd></div>
        </dl>
        <p class="card__links">${linkOrPh(p, "card__ext")}<span class="card__cta" aria-hidden="true">Case study →</span></p>
      </li>`
    )
    .join("");
  return `<section class="section" id="projects" aria-labelledby="projects-title">
    <div class="wrap">
      <header class="section__head">
        <p class="eyebrow hand">Things I've made</p>
        <h2 id="projects-title">Things I've built</h2>
      </header>
      <ul class="cards${projects.length === 1 ? " cards--one" : ""}">${cards}</ul>
    </div>
  </section>`;
}

function flowSketch(p) {
  const col = (label, items) => `<div class="flow__col">
      <p class="flow__label mono">${label}</p>
      <ul>${items.map((x) => `<li class="flow__box">${ph(x)}</li>`).join("")}</ul>
    </div>`;
  const arrow = `<svg class="flow__arrow" viewBox="0 0 64 28" aria-hidden="true" focusable="false"><path d="M3 15 C 18 9, 34 19, 56 13"/><path d="M48 6 L57 13 L49 21"/></svg>`;
  return `<figure class="flow" aria-labelledby="flow-cap">
    <div class="flow__grid">${col("in", p.flowIn)}${arrow}${col("structure", p.flowStructure)}${arrow}${col("out", p.flowOut)}</div>
    <figcaption id="flow-cap" class="hand">how the data flows</figcaption>
  </figure>`;
}

// ---------- substack ----------
const CACHE = path.join(ROOT, "content/.substack-cache.json");
async function substackPosts() {
  const url = site.substack.url;
  if (isPh(url)) {
    warnings.push("Substack URL is a placeholder (content/site.json). Showing the fallback.");
    return { posts: [], source: "placeholder" };
  }
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(url.replace(/\/$/, "") + "/feed", { signal: ctrl.signal, headers: { "user-agent": "portfolio-build" } });
    clearTimeout(t);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const tag = (s, name) => {
      const m = s.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
      return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, "").trim() : "";
    };
    const strip = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8217;|&rsquo;/g, "'").replace(/\s+/g, " ").trim();
    const posts = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 3).map((m) => {
      const it = m[1];
      const desc = strip(tag(it, "description"));
      const img = (it.match(/<enclosure[^>]+url="([^"]+)"/) || [])[1] || "";
      return { title: strip(tag(it, "title")), link: tag(it, "link"), date: tag(it, "pubDate"), excerpt: desc.length > 160 ? desc.slice(0, 157).replace(/\s\S*$/, "") + "..." : desc, img };
    });
    if (!posts.length) throw new Error("feed had no items");
    fs.writeFileSync(CACHE, JSON.stringify({ fetched: NOW.toISOString(), posts }, null, 2));
    return { posts, source: "live" };
  } catch (e) {
    warnings.push(`Substack feed failed (${e.message}). Using ${fs.existsSync(CACHE) ? "the cached posts" : "the fallback card"}.`);
    if (fs.existsSync(CACHE)) return { posts: JSON.parse(fs.readFileSync(CACHE, "utf8")).posts, source: "cache" };
    return { posts: [], source: "none" };
  }
}

function renderWriting({ posts, source }) {
  const s = site.substack;
  const href = isPh(s.url) ? "#" : esc(s.url);
  const subscribe = isPh(s.url)
    ? `<a class="btn btn--primary" href="#writing">Subscribe</a> <mark class="ph">[SUBSTACK URL]</mark>`
    : `<a class="btn btn--primary" href="${href.replace(/\/$/, "")}/subscribe" rel="noopener">Subscribe on Substack</a>`;
  const cards = posts.length
    ? posts
        .map((p) => {
          const d = new Date(p.date);
          const date = isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
          return `<li class="post">
            ${p.img ? `<img class="post__img" src="${esc(p.img)}" alt="" loading="lazy" decoding="async">` : ""}
            <p class="post__date mono">${esc(date)}</p>
            <h3 class="post__title"><a href="${esc(p.link)}" rel="noopener">${esc(p.title)}</a></h3>
            <p class="post__excerpt">${esc(p.excerpt)}</p>
          </li>`;
        })
        .join("")
    : `<li class="post post--fallback">
        <p class="post__date mono">latest posts</p>
        <h3 class="post__title">${isPh(s.url) ? `Post cards appear here once the Substack URL is set. <mark class="ph">[SUBSTACK URL]</mark>` : `<a href="${href}" rel="noopener">Read the latest posts on Substack</a>`}</h3>
      </li>`;
  return `<section class="section writing" id="writing" aria-labelledby="writing-title" data-feed="${source}">
    <div class="wrap writing__inner split">
      <header class="section__head">
        <div class="writing__village">${skyline({ id: "village" }, "")}
          <svg class="street" viewBox="0 0 240 100" aria-hidden="true" focusable="false"><g class="street__view">${villageStreet().map((x, i, all) => `<path d="${x}" pathLength="1" style="--i:${i}"${i === all.length - 1 ? ' class="street__canopy"' : ""}/>`).join("")}</g></svg>
        </div>
        <p class="eyebrow hand">the end of the road, for now</p>
        <h2 id="writing-title">${esc(s.name)}</h2>
        <p class="lede">${ph(s.blurb)}</p>
        <p>${subscribe}</p>
      </header>
      <ul class="posts">${cards}</ul>
    </div>
  </section>`;
}

// ---------- page shell ----------
// The handwritten font is only used for these short notes, so only their letters are downloaded.
const HAND_TEXT = [...new Set([
  ...stops.map((s) => s.city),
  "Stops along the way", "Things I've made", "the end of the road, for now", "where the road is now",
  "a case study", "how the data flows", "header banner: your watercolor goes here", "divider doodle", "corner doodle",
].join(""))].sort().join("");
const absBase = !isPh(site.siteUrl) ? site.siteUrl.replace(/\/$/, "") : (process.env.URL || "").replace(/\/$/, "");
if (!absBase) warnings.push("siteUrl is a placeholder, so og:image is relative. LinkedIn needs an absolute URL: set siteUrl in content/site.json.");
const titleBase = `${site.fullName} · Principal Product Manager, Data and AI`;

// linked = the road itself runs through this gap (drawn by main.js), so no dotted trail
const trail = (prefix, flip = false, linked = false) => `<div class="trail${flip ? " trail--flip" : ""}${linked ? " trail--linked" : ""}" aria-hidden="true">
    ${linked ? "" : `<svg viewBox="0 0 200 120" preserveAspectRatio="none" focusable="false"><path d="M100 0 C 100 40, ${flip ? 150 : 50} 40, ${flip ? 150 : 50} 60 S 100 80, 100 120"/></svg>`}
    ${artSlot("divider", "divider doodle", "trail__art", prefix)}
  </div>`;

function shell({ title, description, prefix, canonicalPath, body, bodyClass = "" }) {
  const ogImg = `${absBase}/assets/og.png`;
  const canon = absBase ? `${absBase}${canonicalPath}` : "";
  const nav = [["About", "about"], ["Road", "road"], ["Projects", "projects"], ["Writing", "writing"], ["Contact", "contact"]];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${canon ? `<link rel="canonical" href="${esc(canon)}">` : ""}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${canon ? `<meta property="og:url" content="${esc(canon)}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400;1,500&family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400;500;600&display=swap">
<link rel="stylesheet" href="${prefix}styles.css">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.fullName,
    alternateName: site.name,
    jobTitle: site.role,
    email: `mailto:${site.email}`,
    sameAs: [site.linkedin],
    knowsLanguage: site.languages,
  })}</script>
<script>(function(h){h.classList.add("m-enter");if(!matchMedia("(prefers-reduced-motion: reduce)").matches){h.classList.add("m-road");setTimeout(function(){if(!window.__mainReady)h.classList.remove("m-road")},5000)}})(document.documentElement)</script>
<script src="${prefix}main.js" defer></script>
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
<header class="topbar nav">
  <div class="wrap topbar__inner">
    <a class="topbar__name" href="${prefix}#top">${esc(site.fullName)}</a>
    <nav aria-label="Sections"><ul>${nav.map(([l, id]) => `<li><a href="${prefix}#${id}">${l}</a></li>`).join("")}</ul></nav>
    <a class="btn btn--primary btn--small" href="${prefix}${site.cvFile}" download>Download CV</a>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="footer closing" id="contact-footer">
  <div class="wrap footer__inner mono">
    <span>© ${NOW.getFullYear()} ${esc(site.fullName)}</span>
    <span>${esc(site.location)}</span>
  </div>
</footer>
</body>
</html>`;
}

// ---------- pages ----------
// The tagline, with "navigate" animated: its letters start scattered and settle into line,
// then a dotted route draws in underneath. Screen readers get the plain word.
function taglineHtml(t) {
  const m = String(t).match(/^(.*?)(navigate)(.*)$/i);
  if (!m) return esc(t);
  const letters = [...m[2]].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join("");
  // the route a tiny plane flies under the word: a gentle wave, one loop-the-loop, then a climb out past the last letter
  const ROUTE = "M3 34 C 36 24, 70 46, 108 36 C 140 28, 178 50, 192 30 C 201 10, 166 8, 166 28 C 166 48, 214 46, 246 36 C 266 30, 282 20, 294 8";
  const PLANE = "M11 0 L4 -1.5 L-1 -9 L-3.6 -9 L-0.6 -1.7 L-6.2 -1.5 L-8.6 -4.6 L-10.2 -4.6 L-8.8 0 L-10.2 4.6 L-8.6 4.6 L-6.2 1.5 L-0.6 1.7 L-3.6 9 L-1 9 L4 1.5 Z";
  const lead = esc(m[1]).replace(/messy data/i, '<span class="hl">$&</span>');
  return `${lead}<span class="navword"><span class="visually-hidden">${esc(m[2])}</span><span class="navword__letters" aria-hidden="true">${letters}</span><svg class="navword__route" viewBox="0 0 300 60" aria-hidden="true" focusable="false" style="--route: path('${ROUTE}')">
      <defs><mask id="nav-reveal" maskUnits="userSpaceOnUse" x="-10" y="-10" width="320" height="80"><path class="navword__wipe" d="${ROUTE}" pathLength="1"/></mask></defs>
      <path class="navword__dots" d="${ROUTE}" mask="url(#nav-reveal)"/>
      <g class="navword__plane"><path d="${PLANE}" transform="scale(1.2)"/></g>
    </svg></span>${esc(m[3])}`;
}

function renderHome(feed) {
  const prefix = "";
  const about = markdown(fs.readFileSync(path.join(ROOT, "content/about.md"), "utf8"));
  const dest = stops[stops.length - 1];
  const thread = renderThread();
  const body = `
<svg class="road-link" aria-hidden="true" focusable="false"></svg>
<section class="hero" id="top" aria-labelledby="hero-title" data-enter>
  <div class="wrap hero__inner">
    <div class="hero__text">
      <p class="hero__coords mono">${esc(site.location)}</p>
      <h1 id="hero-title" class="hero__name">${esc(site.fullName)}</h1>
      <p class="hero__role">${esc(site.role)}</p>
      <p class="hero__tagline">${taglineHtml(site.tagline)}</p>
      <p class="hero__ctas">
        <a class="btn btn--ghost" href="#projects">View projects</a>
        ${cvButton(prefix)}
      </p>
    </div>
    <div class="hero__art thread" data-thread>
      ${thread.html}
      <p class="thread__foot"><button class="thread__replay mono" type="button" hidden>replay</button></p>
    </div>
    <div class="hero__aside">
      <p class="hero__pos">${esc(site.positioning)}</p>
      <p class="hero__langs mono">${site.languages.join(" · ")}</p>
    </div>
  </div>
</section>
${trail(prefix, false, true)}
<section class="section about" id="about" aria-labelledby="about-title">
  <div class="wrap about__inner split">
    <h2 id="about-title">About me</h2>
    <div class="prose">${about}</div>
  </div>
</section>
${trail(prefix, true, true)}
${renderRoad(prefix)}
${trail(prefix)}
${renderProjects(prefix)}
<div class="vroad" aria-hidden="true">
  <svg viewBox="0 0 1000 420" preserveAspectRatio="none" focusable="false"><path d="M760 0 C 760 40, 900 50, 880 95 S 640 120, 620 160 S 760 205, 700 240 S 380 250, 360 295 S 470 345, 400 375 S 160 380, 160 420"/></svg>
</div>
${renderWriting(feed)}
${trail(prefix)}
<section class="section contact" id="contact" aria-labelledby="contact-title">
  <div class="wrap">
    <h2 id="contact-title">Contact</h2>
    <ul class="contact__list">
      <li><span class="mono">email</span><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>
      <li><span class="mono">linkedin</span><a href="${esc(site.linkedin)}" rel="noopener">${esc(site.linkedin.replace(/^https?:\/\/(www\.)?/, ""))}</a></li>
    </ul>
    <p class="contact__ctas"><a class="btn btn--primary" href="mailto:${esc(site.email)}">Email me</a><a class="btn btn--ghost" href="${esc(site.linkedin)}" rel="noopener">Open my LinkedIn</a></p>
  </div>
</section>`;
  return shell({ title: titleBase, description: site.positioning, prefix, canonicalPath: "/", body });
}

function renderProjectPage(p) {
  const prefix = "../../";
  const idx = projects.indexOf(p);
  const next = projects[(idx + 1) % projects.length];
  const body = `
<article class="case wrap">
  <p class="case__back"><a href="${prefix}#projects">← All projects</a></p>
  <header class="case__head">
    <p class="eyebrow hand">a case study</p>
    <h1>${ph(p.title)}</h1>
    <p class="lede">${ph(p.summary)}</p>
    <dl class="case__facts">
      <div><dt class="mono">for</dt><dd>${ph(p.audience || "[ADD WHO IT'S FOR]")}</dd></div>
      <div><dt class="mono">tools</dt><dd><ul class="tags">${p.tools.map((t) => `<li>${ph(t)}</li>`).join("")}</ul></dd></div>
      <div><dt class="mono">link</dt><dd>${linkOrPh(p)}</dd></div>
    </dl>
  </header>
  ${p.screenshot ? screenshot(p, prefix, "case__shot") : ""}
  ${flowSketch(p)}
  <div class="prose case__body">${markdown(p.body)}</div>
  ${next !== p ? `<nav class="case__next" aria-label="Next project"><a href="${prefix}projects/${next.slug}/">Next: ${ph(next.title)} →</a></nav>` : ""}
</article>`;
  return shell({
    title: `${isPh(p.title) ? "Project" : p.title} · ${site.name}`,
    description: isPh(p.summary) ? site.positioning : p.summary,
    prefix,
    canonicalPath: `/projects/${p.slug}/`,
    body,
    bodyClass: "page-case",
  });
}

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === "README.md") continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

// ---------- run ----------
const feed = await substackPosts();
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, "index.html"), renderHome(feed));
for (const p of projects) {
  const dir = path.join(DIST, "projects", p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), renderProjectPage(p));
}
fs.copyFileSync(path.join(ROOT, "src/styles.css"), path.join(DIST, "styles.css"));
fs.copyFileSync(path.join(ROOT, "src/main.js"), path.join(DIST, "main.js"));
copyDir(path.join(ROOT, "assets"), path.join(DIST, "assets"));
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n${absBase ? `Sitemap: ${absBase}/sitemap.xml\n` : ""}`);
if (absBase)
  fs.writeFileSync(
    path.join(DIST, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["/", ...projects.map((p) => `/projects/${p.slug}/`)]
      .map((u) => `  <url><loc>${absBase}${u}</loc></url>`)
      .join("\n")}\n</urlset>\n`
  );

console.log(`Built ${1 + projects.length} pages into dist/. Road: ${stops.length} stops, ${fmtInt(totalKm)} km. Substack: ${feed.source}.`);
for (const w of warnings) console.log(`  ! ${w}`);
