// Road drawing, Map/Ledger toggle, sortable ledger, stop notes. No libraries.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- stop notes: tap to expand ----------
  document.querySelectorAll(".sign__more").forEach((btn) => {
    btn.addEventListener("click", () => {
      const stop = btn.closest(".stop");
      const open = !stop.classList.contains("is-open");
      stop.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  // ---------- Map view / Ledger view ----------
  const viewBtns = document.querySelectorAll("[data-view]");
  const panels = document.querySelectorAll("[data-panel]");
  const setView = (v) => {
    viewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
    panels.forEach((p) => (p.hidden = p.dataset.panel !== v));
    try { localStorage.setItem("road-view", v); } catch (e) {}
    if (v === "map") requestAnimationFrame(drawRoad);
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
    const top = document.getElementById("top"); if (top) io.observe(top); // hero on screen: no link marked
  }

  // ---------- the road ----------
  const survey = document.querySelector(".survey");
  const svg = survey && survey.querySelector(".road__svg");
  if (!svg) return;
  let drawn = 0; // fraction of road drawn; only ever grows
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
    if (!survey.offsetParent) return; // hidden (ledger view)
    const box = survey.getBoundingClientRect();
    const W = box.width, H = survey.clientHeight;
    const desktop = W >= 820;
    // pin each stop where its skyline's ground line sits
    survey.querySelectorAll(".stop").forEach((stop) => {
      const sky = stop.querySelector(".sky");
      const body = stop.querySelector(".stop__body");
      if (!sky || !body) return;
      const r = sky.getBoundingClientRect(), top = r.top - body.getBoundingClientRect().top;
      if (r.height) stop.style.setProperty("--pin-y", `${Math.round(top + r.height * (sky.tagName === "IMG" ? 0.96 : 0.88))}px`);
    });
    const pins = [...survey.querySelectorAll(".stop__pin")].map((p) => {
      const r = p.getBoundingClientRect();
      const stop = p.closest(".stop");
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, shift: Number(stop.dataset.shift || 0) };
    });
    if (!pins.length) return;

    // Build a meandering path through the pins. Bigger swings where the data says
    // company type or industry changed (data-shift), small ones elsewhere.
    const start = { x: pins[0].x, y: 0 };
    let d = `M ${start.x} ${start.y} C ${start.x} ${pins[0].y * 0.5}, ${pins[0].x} ${pins[0].y * 0.5}, ${pins[0].x} ${pins[0].y}`;
    for (let i = 1; i < pins.length; i++) {
      const a = pins[i - 1], b = pins[i];
      const dy = b.y - a.y;
      const dir = b.x >= a.x ? 1 : -1;
      const swing = desktop ? 40 + b.shift * 70 : 6 + b.shift * 9;
      const k = 0.55 + b.shift * 0.08;
      const c1x = desktop ? a.x - dir * swing : a.x + (i % 2 ? swing : -swing);
      const c2x = desktop ? b.x + dir * swing : b.x - (i % 2 ? swing : -swing);
      d += ` C ${c1x} ${a.y + dy * k}, ${c2x} ${b.y - dy * k}, ${b.x} ${b.y}`;
    }

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = H + "px";
    svg.replaceChildren();

    const defs = el("defs", {}, svg);
    const m = el("mask", { id: "road-reveal", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: W, height: H }, defs);
    const scale = desktop ? 1 : 0.72;
    mask = el("path", { d, stroke: "#fff", "stroke-width": 60, fill: "none" }, m);

    const g = el("g", { mask: "url(#road-reveal)" }, svg);
    el("path", { d, class: "r-halo", "stroke-width": 9 }, g); // the pen line breaks the grid
    const center = el("path", { d, class: "r-line", "stroke-width": 1.5 }, g);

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

    mask.style.strokeDasharray = `${length} ${length}`;
    update();
  }

  function update() {
    if (!mask) return;
    if (reduce.matches) drawn = 1;
    else {
      const r = survey.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh * 0.8 - r.top) / Math.max(1, r.height);
      drawn = Math.max(drawn, Math.min(1, Math.max(0, p)));
    }
    mask.style.strokeDashoffset = String(length * (1 - drawn));
  }

  const schedule = (fn) => { let id = 0; return () => { cancelAnimationFrame(id); id = requestAnimationFrame(fn); }; };
  window.addEventListener("scroll", schedule(update), { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(schedule(drawRoad)).observe(survey);
  else window.addEventListener("resize", schedule(drawRoad));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawRoad);
  drawRoad();
})();
