// Road drawing, Map/Ledger toggle, sortable ledger, stop notes. No libraries.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- open a stop: the sign expands into a panel ----------
  const panel = document.getElementById("stop-panel");
  const panelBody = panel && panel.querySelector(".panel__body");
  let opener = null;
  const ease = "cubic-bezier(.2,.7,.2,1)";
  // FLIP: start the panel at the clicked sign's box and grow it to its own.
  function grow(from, reverse) {
    if (reduce.matches || !from || !panel.animate) return null;
    const a = from.getBoundingClientRect(), b = panel.getBoundingClientRect();
    if (!a.width || !b.width) return null;
    const t = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${Math.max(0.05, a.height / b.height)})`;
    const frames = [{ transform: t, opacity: 0.2, transformOrigin: "0 0", borderRadius: "28px" }, { transform: "none", opacity: 1, transformOrigin: "0 0", borderRadius: "14px" }];
    panelBody.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: reverse ? 160 : 420, easing: "ease", direction: reverse ? "reverse" : "normal" });
    return panel.animate(frames, { duration: reverse ? 260 : 440, easing: ease, direction: reverse ? "reverse" : "normal" });
  }
  function fill(id) {
    const tpl = document.getElementById(`tpl-${id}`);
    if (!tpl) return false;
    panelBody.replaceChildren(tpl.content.cloneNode(true));
    panel.dataset.stop = id;
    panel.scrollTop = 0;
    return true;
  }
  function openStop(id, btn) {
    if (!panel || !fill(id)) return;
    opener = btn;
    if (!panel.open) {
      panel.showModal();
      document.documentElement.classList.add("is-locked");
      grow(btn && btn.closest(".sign"));
    }
    const sky = panelBody.querySelector(".sky");
    if (sky && !reduce.matches) sky.querySelectorAll("path").forEach((p) => p.animate([{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }], { duration: 900, delay: 150 + Number(p.style.getPropertyValue("--i") || 0) * 45, easing: "cubic-bezier(.45,.1,.3,1)", fill: "backwards" }));
    const first = panelBody.querySelector(".panel__place");
    if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); }
  }
  function closeStop() {
    if (!panel || !panel.open) return;
    const back = opener && document.querySelector(`.sign__open[data-stop="${panel.dataset.stop}"]`);
    const anim = grow(back && back.closest(".sign"), true);
    const done = () => { panel.close(); };
    if (anim) anim.onfinish = done; else done();
  }
  if (panel) {
    document.querySelectorAll(".sign__open").forEach((btn) => btn.addEventListener("click", () => openStop(btn.dataset.stop, btn)));
    panel.addEventListener("click", (e) => {
      if (e.target === panel) return closeStop(); // backdrop
      const step = e.target.closest(".panel__step");
      if (step) { opener = document.querySelector(`.sign__open[data-stop="${step.dataset.stop}"]`); return openStop(step.dataset.stop, opener); }
      if (e.target.closest("[data-close]")) closeStop();
    });
    panel.addEventListener("cancel", (e) => { e.preventDefault(); closeStop(); });
    panel.addEventListener("close", () => {
      document.documentElement.classList.remove("is-locked");
      const back = document.querySelector(`.sign__open[data-stop="${panel.dataset.stop}"]`);
      if (back) back.focus({ preventScroll: true });
    });
    panel.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const step = panel.querySelector(`.panel__step--${e.key === "ArrowLeft" ? "prev" : "next"}`);
      if (step) step.click();
    });
  }

  // ---------- Map view / Ledger view ----------
  const viewBtns = document.querySelectorAll("[data-view]");
  const panels = document.querySelectorAll("[data-panel]");
  const setView = (v) => {
    viewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
    panels.forEach((p) => (p.hidden = p.dataset.panel !== v));
    try { localStorage.setItem("road-view", v); } catch (e) {}
    requestAnimationFrame(drawRoad);
  };
  viewBtns.forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  try { const saved = localStorage.getItem("road-view"); if (saved === "ledger") setView("ledger"); } catch (e) {}

  // ---------- sortable ledger ----------
  const table = document.querySelector(".ledger");
  if (table) {
    const tbody = table.tBodies[0];
    table.querySelectorAll("[data-sort-col]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const col = Number(btn.dataset.sortCol);
        const th = btn.parentElement;
        const dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
        table.querySelectorAll("th").forEach((t) => t.setAttribute("aria-sort", "none"));
        th.setAttribute("aria-sort", dir);
        const val = (tr) => tr.cells[col].dataset.sort || "";
        const rows = [...tbody.rows].sort((a, b) => {
          const x = val(a), y = val(b);
          const nx = Number(x), ny = Number(y);
          const c = !isNaN(nx) && !isNaN(ny) && x !== "" && y !== "" ? nx - ny : x.localeCompare(y, "en", { sensitivity: "base" });
          return dir === "ascending" ? c : -c;
        });
        rows.forEach((r) => tbody.appendChild(r));
      });
    });
  }

  // ---------- nav: mark the section on screen ----------
  const navLinks = [...document.querySelectorAll('.topbar nav a[href*="#"]')];
  const byId = new Map(navLinks.map((a) => [a.hash.slice(1), a]));
  if ("IntersectionObserver" in window && byId.size) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => { a.classList.remove("is-current"); a.removeAttribute("aria-current"); });
        const a = byId.get(e.target.id);
        if (a) { a.classList.add("is-current"); a.setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  // ---------- the hero thread: a tangle pulls out into a single red string ----------
  // Timeline (s): 0-1.0 the tangle sits and wobbles, 1.0-2.6 it pulls out into the string.
  // Plays once when the hero is on screen; "replay" (or a click on the drawing) repeats it.
  // With reduced motion the tangle simply stays.
  const TH = document.querySelector("[data-thread]");
  const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2);
  const thread = { exit: null };
  if (TH) {
    const replay = TH.querySelector(".thread__replay");
    let v = null, run = 0, t0 = 0;
    const measure = () => {
      v = [...TH.querySelectorAll("svg")].find((x) => x.getClientRects().length);
      if (!v || v.T) return;
      const q = (c) => v.querySelector(c);
      Object.assign(v, { road: q(".thread__road"), tg: q(".thread__tangle"), th: q(".thread__tangle-halo") });
      // resample tangle and string to the same number of points
      // (the tangle is straight segments, so it is resampled from its own points: much faster)
      const N = +v.dataset.n, L = v.road.getTotalLength();
      v.d0 = v.tg.getAttribute("d");
      const n = v.d0.match(/-?[\d.]+/g).map(Number), P = [], cum = [0];
      for (let i = 0; i < n.length; i += 2) { P.push({ x: n[i], y: n[i + 1] }); if (i) cum.push(cum[cum.length - 1] + Math.hypot(n[i] - n[i - 2], n[i + 1] - n[i - 1])); }
      const tl = cum[cum.length - 1];
      v.T = []; v.R = [];
      for (let i = 0, j = 0; i < N; i++) {
        const want = (tl * i) / (N - 1);
        while (j < cum.length - 2 && cum[j + 1] < want) j++;
        const f = (want - cum[j]) / (cum[j + 1] - cum[j] || 1), a = P[j], b = P[j + 1];
        v.T.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
        v.R.push(v.road.getPointAtLength((L * i) / (N - 1)));
      }
    };
    // where the hero thread leaves the drawing, for the road below to carry on from
    thread.exit = () => {
      measure();
      if (!v) return null;
      const p = v.road.getPointAtLength(v.road.getTotalLength()), m = v.getScreenCTM(); // the svg, since the string may be hidden
      return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
    };
    const frame = (t) => {
      const N = v.T.length, tau = cl((t - 1) / 1.6), w = 1.8 * (1 - cl((t - 1) / 0.6));
      let d = "";
      for (let i = 0; i < N; i++) {
        // both ends stay put; the middle lets go last, as if pulled taut from both ends
        const u = i / (N - 1), p = io(cl((tau - 0.3 * (1 - Math.abs(2 * u - 1))) / 0.7)), a = v.T[i], b = v.R[i], k = (1 - p) * w * Math.sin(Math.PI * u);
        d += (i ? "L" : "M") + (a.x + (b.x - a.x) * p + Math.sin(t * 5 + i * 0.21) * k).toFixed(1) + " " + (a.y + (b.y - a.y) * p + Math.cos(t * 4.3 + i * 0.17) * k).toFixed(1);
      }
      v.tg.setAttribute("d", d); v.th.setAttribute("d", d);
    };
    const done = () => {
      run = 0;
      TH.classList.add("is-done");
      if (v) { v.tg.setAttribute("d", v.d0); v.th.setAttribute("d", v.d0); }
      replay.hidden = false;
    };
    const step = (now) => { const t = (now - t0) / 1000; if (t >= 2.6) return done(); frame(t); run = requestAnimationFrame(step); };
    const play = () => {
      if (run || reduce.matches) return;
      measure();
      if (!v) return;
      TH.classList.remove("is-done");
      replay.hidden = true;
      t0 = performance.now();
      run = requestAnimationFrame(step);
    };
    TH.addEventListener("click", play);
    if (!reduce.matches) {
      // start once fonts have settled, the tab is visible and the drawing is on screen
      const whenVisible = () => new Promise((r) => (document.hidden ? document.addEventListener("visibilitychange", function f() { if (!document.hidden) { document.removeEventListener("visibilitychange", f); r(); } }) : r()));
      Promise.race([document.fonts ? document.fonts.ready : 0, new Promise((r) => setTimeout(r, 600))]).then(whenVisible).then(() => {
        if (!("IntersectionObserver" in window)) return play();
        const ob = new IntersectionObserver((e) => { if (e[0].isIntersecting) { ob.disconnect(); setTimeout(play, 150); } }, { threshold: 0.5 });
        ob.observe(TH);
      });
    }
  }

  // ---------- the road ----------
  const survey = document.querySelector(".survey");
  const svg = survey && survey.querySelector(".road__svg");
  if (!svg) return;
  let drawn = 0; // fraction of road drawn; only ever grows
  if (!reduce.matches) document.documentElement.classList.add("m-road");
  let mask = null, length = 0;

  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  // Simple linework marks (replaced by Corinna's art when assets/art/olive.* or lavender.* exist)
  function olive(g) {
    el("path", { d: "M0 0 C 6 -10, 14 -18, 26 -22" }, g);
    [[6, -7, -40], [12, -13, 25], [17, -16, -35], [22, -20, 30]].forEach(([x, y, r]) =>
      el("ellipse", { class: "leaf", cx: x, cy: y, rx: 5, ry: 2, transform: `rotate(${r} ${x} ${y})` }, g)
    );
  }
  function lavender(g) {
    el("path", { d: "M0 0 C 1 -10, 2 -18, 4 -28" }, g);
    [[2, -16], [2.6, -20], [3.2, -24], [3.8, -28]].forEach(([x, y]) => {
      el("ellipse", { class: "bud", cx: x - 2, cy: y, rx: 1.6, ry: 2.4 }, g);
      el("ellipse", { class: "bud", cx: x + 2, cy: y + 1, rx: 1.6, ry: 2.4 }, g);
    });
  }

  function drawRoad() {
    // Map view measures from the survey; Ledger view only needs the stretch down to the table.
    const o = survey.offsetParent ? survey : document.querySelector(".road__ledger");
    if (!o || !o.offsetParent) return;
    const mapOn = o === survey;
    const box = o.getBoundingClientRect();
    const W = box.width, H = survey.clientHeight;
    const desktop = W >= 820;
    let pins = [];
    if (mapOn) {
      // pin each stop where its skyline's ground line sits
      survey.querySelectorAll(".stop").forEach((stop) => {
        const sky = stop.querySelector(".sky");
        const body = stop.querySelector(".stop__body");
        if (!sky || !body) return;
        const r = sky.getBoundingClientRect(), top = r.top - body.getBoundingClientRect().top;
        if (r.height) stop.style.setProperty("--pin-y", `${Math.round(top + r.height * (sky.tagName === "IMG" ? 0.96 : 0.88))}px`);
      });
      pins = [...survey.querySelectorAll(".stop__pin")].map((p) => {
        const r = p.getBoundingClientRect();
        const stop = p.closest(".stop");
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, shift: Number(stop.dataset.shift || 0) };
      });
    }
    const sx = pins.length ? pins[0].x : 20; // the left-edge line on narrow screens
    const lo = desktop ? W * 0.37 : Math.max(5, sx - 15);
    const hi = desktop ? W * 0.63 : sx + 15;
    const mid = (lo + hi) / 2, amp = (hi - lo) / 2;

    // One road from the end of the hero thread: through About, past the section head, then the stops.
    const pts = [];
    const ex = thread.exit && thread.exit();
    const rel = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return { t: r.top - box.top, b: r.bottom - box.top }; };
    if (ex) {
      const ab = rel("about"), rs = rel("road");
      const X = (f, n) => (desktop ? W * f : sx + n);
      pts.push({ x: ex.x - box.left, y: ex.y - box.top },
        { x: X(0.4, 7), y: ab.t + 10 }, { x: X(0.36, -5), y: (ab.t + ab.b) / 2 }, { x: X(0.41, 6), y: ab.b - 10 },
        { x: X(0.86, -4), y: rs.t + 40 }, { x: X(0.84, 5), y: (rs.t + 40) / 2 - 20 });
    }
    const seam = pts.length;
    pts.push({ x: desktop ? (mapOn ? W * 0.78 : W * 0.84) : sx, y: 0 });
    if (pins.length) {
      // one lazy bend before the first stop
      if (pins[0].y > 80) pts.push({ x: desktop ? mid + amp * 0.7 : hi, y: pins[0].y * 0.5 });
      pts.push(pins[0]);
      // extra bends between stops, more of them where company type or industry changed (data-shift)
      for (let i = 1; i < pins.length; i++) {
        const a = pins[i - 1], b = pins[i];
        const dir = desktop ? (b.x >= a.x ? 1 : -1) : (i % 2 ? 1 : -1);
        const n = Math.max(1, Math.min(4, Math.round((b.y - a.y) / (desktop ? 150 : 170)) + b.shift));
        for (let k = 1; k <= n; k++) {
          const side = (k % 2 ? -1 : 1) * dir * (n % 2 ? -1 : 1);
          const f = 0.8 + 0.2 * Math.sin(i * 2.1 + k); // a little irregular, like a hand
          pts.push({ x: mid + side * amp * f, y: a.y + ((b.y - a.y) * k) / (n + 1) });
        }
        pts.push(b);
      }
    }
    // Catmull-Rom through every point, as cubic Beziers; it leaves the hero heading straight down
    const P = [{ x: pts[0].x, y: pts[0].y - 60 }, ...pts, pts[pts.length - 1]];
    const seg = (i) => {
      const p0 = P[i], p1 = P[i + 1], p2 = P[i + 2], p3 = P[i + 3] || p2, f = (n) => n.toFixed(1);
      return ` C ${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)}, ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)}, ${f(p2.x)} ${f(p2.y)}`;
    };
    let dLink = `M ${pts[0].x} ${pts[0].y}`, d = `M ${pts[seam].x} ${pts[seam].y}`;
    for (let i = 0; i < pts.length - 1; i++) i < seam ? (dLink += seg(i)) : (d += seg(i));

    // the stretch above the map lives in its own layer behind the page content
    const layer = document.querySelector(".road-link");
    if (layer && ex) {
      const m = layer.parentElement.getBoundingClientRect();
      layer.style.height = `${box.top - m.top + 2}px`;
      layer.replaceChildren();
      const lg = el("g", { transform: `translate(${box.left - m.left} ${box.top - m.top})` }, layer);
      el("path", { d: dLink, class: "r-halo" }, lg);
      el("path", { d: dLink, class: "r-line" }, lg);
    }
    if (!mapOn || !pins.length) return;

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = H + "px";
    svg.replaceChildren();

    const defs = el("defs", {}, svg);
    const m = el("mask", { id: "road-reveal", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H }, defs);
    const scale = desktop ? 1 : 0.72;
    mask = el("path", { d, stroke: "#fff", "stroke-width": 60, fill: "none" }, m);

    const g = el("g", { mask: "url(#road-reveal)" }, svg);
    el("path", { d, class: "r-halo", "stroke-width": 9 }, g); // the pen line breaks the grid
    const center = el("path", { d, class: "r-line", "stroke-width": 1.8 }, g);

    // tick marks along the road, like a surveyor's chain
    length = center.getTotalLength();
    const step = desktop ? 54 : 44;
    const ticks = el("g", {}, g);
    for (let s = step; s < length; s += step) {
      const p = center.getPointAtLength(s), q = center.getPointAtLength(Math.min(length, s + 1));
      const ang = Math.atan2(q.y - p.y, q.x - p.x);
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      const off = 6, len = (s / step) % 5 === 0 ? 7 : 4;
      el("line", { class: "r-tick", x1: p.x + nx * off, y1: p.y + ny * off, x2: p.x + nx * (off + len), y2: p.y + ny * (off + len) }, ticks);
    }

    // a couple of small marks beside the road
    const marks = desktop ? [[0.36, "olive"], [0.72, "lavender"]] : [];
    marks.forEach(([f, kind]) => {
      const p = center.getPointAtLength(length * f);
      const side = desktop ? (p.x > W / 2 ? 1 : -1) : 1;
      const x = p.x + side * (desktop ? 34 : 18), y = p.y + 8;
      const src = survey.dataset[kind];
      if (src) {
        el("image", { href: src, x: x - 22, y: y - 44, width: 44, height: 44 }, g);
      } else {
        const mg = el("g", { class: `r-mark${kind === "lavender" ? " r-mark--lav" : ""}`, transform: `translate(${x} ${y}) scale(${side} 1)` }, g);
        (kind === "olive" ? olive : lavender)(mg);
      }
    });

    // where along the road each stop sits, so it can light up as the road reaches it
    const stopEls = [...survey.querySelectorAll(".stop")];
    let s0 = 0;
    pinAt = pins.map((p) => {
      let best = s0, bd = Infinity;
      for (let s = s0; s <= length; s += 3) {
        const q = center.getPointAtLength(s), dd = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
        if (dd < bd) { bd = dd; best = s; }
        if (dd > bd + 4e4) break;
      }
      s0 = best;
      return best / length;
    });
    pinAt.forEach((f, i) => (pinAt[i] = { f, el: stopEls[i] }));

    // a small traveller rides the tip of the road
    traveler = reduce.matches ? null : el("g", { class: "r-trav" }, svg);
    if (traveler) {
      el("circle", { class: "r-traveler", r: desktop ? 6 : 5 }, traveler);
      el("circle", { class: "r-traveler-dot", r: 2 }, traveler);
    }
    roadPath = center;
    mask.style.strokeDasharray = `${length} ${length}`;
    shown = Math.min(shown, drawn);
    paint();
    update();
  }

  let pinAt = [], traveler = null, roadPath = null, shown = 0, loop = 0;
  // shown eases toward drawn, so the pen keeps moving a moment after you stop scrolling
  function paint() {
    if (!mask) return;
    mask.style.strokeDashoffset = String(length * (1 - shown));
    pinAt.forEach(({ f, el }) => el && el.classList.toggle("is-reached", shown >= f - 0.004 || el.classList.contains("is-reached")));
    if (traveler && roadPath) {
      const p = roadPath.getPointAtLength(Math.max(0, length * shown));
      traveler.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      traveler.style.opacity = shown > 0.002 && shown < 0.999 ? "1" : "0";
    }
  }
  function tick() {
    const gap = drawn - shown;
    shown = Math.abs(gap) < 0.0005 ? drawn : shown + gap * 0.09;
    paint();
    loop = shown === drawn ? 0 : requestAnimationFrame(tick);
  }
  function update() {
    if (!mask) return;
    if (reduce.matches) { drawn = shown = 1; return paint(); }
    const r = survey.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = (vh * 0.75 - r.top) / Math.max(1, r.height);
    drawn = Math.max(drawn, Math.min(1, Math.max(0, p)));
    if (!loop) loop = requestAnimationFrame(tick);
  }

  const schedule = (fn) => { let id = 0; return () => { cancelAnimationFrame(id); id = requestAnimationFrame(fn); }; };
  window.addEventListener("scroll", schedule(update), { passive: true });
  if ("ResizeObserver" in window) { const ro = new ResizeObserver(schedule(drawRoad)); ro.observe(survey); ro.observe(document.getElementById("main")); }
  else window.addEventListener("resize", schedule(drawRoad));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawRoad);
  drawRoad();
})();
