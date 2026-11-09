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

  // ---------- the hero: a cluster of 0s and 1s streams onto a dotted line ----------
  // Timeline (s): 0-1.4 the cluster spins, 1.4-3.0 the digits fly onto the line one per dot,
  // left to right, and the dotted line appears behind them. Plays once when the hero is on
  // screen; "replay" (or a click on the drawing) repeats it. With reduced motion it stays still.
  const TH = document.querySelector("[data-thread]");
  const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2);
  const thread = { exit: null, retract: null, idle: null };
  // The stretch of line below the hero draws itself after the hero animation ("winds down the
  // page") and the page follows it to the road. linkF is how much of it is drawn (0 to 1).
  // linkLen: its length in px. Once the plane has landed the trail fades away (linkGone);
  // with reduced motion there is no flight and no trail.
  let linkF = TH && !reduce.matches ? 0 : 1, setLink = () => {}, linkLen = 0, linkGone = !TH || reduce.matches;
  let flying = false;
  function windDown() {
    if (flying) return;
    flying = true;
    linkF = 0; linkGone = false;
    const layer0 = document.querySelector(".road-link");
    if (layer0) layer0.classList.remove("is-gone");
    setLink(0);
    const road = document.getElementById("road"), bar = document.querySelector(".topbar");
    const from = window.scrollY, to = Math.max(from, road.getBoundingClientRect().top + from - (bar ? bar.offsetHeight : 0) + 8);
    // the page follows the plane only if the visitor has not scrolled yet, and stops following
    // the moment they scroll, tap or press a key; the plane itself always flies at the same pace
    let follow = from < 40 && to > from + 40;
    const D = Math.min(10, Math.max(7, linkLen / 320)); // seconds: about 320px of trail a second
    let t0 = 0, y = from, handed = false;
    const quit = () => { follow = false; };
    const evs = ["wheel", "touchstart", "keydown", "mousedown"];
    evs.forEach((e) => window.addEventListener(e, quit, { passive: true, once: true }));
    const REEL = 1.6; // seconds: the hero line reels in toward its far end before the plane takes off
    const tick = (now) => {
      t0 ||= now;
      const r = (now - t0) / 1000;
      if (r < REEL) { thread.retract && thread.retract(io(r / REEL)); return requestAnimationFrame(tick); }
      thread.retract && thread.retract(1);
      const k = cl((r - REEL) / D);
      // ease in, then cruise at a steady speed into the road (no stopping: the road plane carries on at this speed)
      const A = 0.15, fk = k < A ? (k * k) / (2 * A) / (1 - A / 2) : (k - A / 2) / (1 - A / 2);
      linkF = Math.max(linkF, fk);
      const tip = setLink(linkF);
      if (follow) {
        // keep the plane a little above the middle of the screen; never scroll back up
        const want = linkF >= 1 ? to : Math.min(to, Math.max(from, tip ? tip - innerHeight * 0.45 : y));
        y = Math.max(y, y + (want - y) * 0.06);
        window.scrollTo(0, y);
      }
      if (linkF >= 1 && !handed) {
        // arrived at the top of the road: the same plane flies on down the road, at the same speed
        handed = true;
        linkGone = true;
        flying = false;
        const layer = document.querySelector(".road-link");
        if (layer) layer.classList.add("is-gone");
        thread.idle && thread.idle();
        document.documentElement.classList.remove("intro-running");
        document.dispatchEvent(new CustomEvent("plane:landed", { detail: { speed: linkLen / (D * (1 - 0.15 / 2)) } }));
      }
      if (linkF < 1 || (follow && to - y > 2)) return requestAnimationFrame(tick);
      evs.forEach((ev) => window.removeEventListener(ev, quit));
    };
    requestAnimationFrame(tick);
  }
  if (TH) {
    const replay = TH.querySelector(".thread__replay");
    const TILT = 0.38, T1 = 2.4, SPREAD = 1.8, FLY = 1.1, GLYPHS = "0101010101{}[]<>#%/=:+"; // match src/thread.mjs
    let v = null, run = 0, t0 = 0, bits = [], dots = [], L = 0, sc = 1, launched = false;
    // same maths as place() in src/thread.mjs
    const place = (p, B, a) => {
      const c = Math.cos(a), s = Math.sin(a), x = p.x * c + p.z * s, z0 = -p.x * s + p.z * c;
      return { x: B.cx + B.r * x, y: B.cy + B.r * (p.y * Math.cos(TILT) - z0 * Math.sin(TILT)), z: p.y * Math.sin(TILT) + z0 * Math.cos(TILT) };
    };
    // While it plays, the moving symbols are painted on a canvas laid over the drawing: one cheap
    // paint per frame instead of hundreds of SVG updates (which was slow on phones). The SVG keeps
    // the still cluster for visitors without animation.
    let cv = null, ctx = null, dpr = 1, font = 12, ink = "#7D1D1A";
    const placeCanvas = () => {
      if (!v) return;
      if (!cv) { cv = document.createElement("canvas"); cv.className = "bits-canvas"; cv.setAttribute("aria-hidden", "true"); TH.appendChild(cv); ctx = cv.getContext("2d"); }
      const a = v.getBoundingClientRect(), t = TH.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      Object.assign(cv.style, { left: `${a.left - t.left}px`, top: `${a.top - t.top}px`, width: `${a.width}px`, height: `${a.height}px` });
      cv.width = Math.round(a.width * dpr); cv.height = Math.round(a.height * dpr);
      font = parseFloat(getComputedStyle(v.querySelector(".bits")).fontSize) || 12;
      ink = getComputedStyle(document.documentElement).getPropertyValue("--burgundy").trim() || ink;
    };
    const begin = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${font}px "IBM Plex Mono", ui-monospace, monospace`; };
    const put = (b, x, y, k, o) => { if (o <= 0.01) return; const m = dpr * sc; ctx.globalAlpha = o; ctx.setTransform(m * k, 0, 0, m * k, m * x, m * y); ctx.fillText(b.ch, 0, 0); };
    const measure = () => {
      const was = v;
      v = [...TH.querySelectorAll("svg")].find((x) => x.getClientRects().length);
      if (!v) return;
      const w = v.getBoundingClientRect().width;
      if (v === was && v.measuredAt === w) return; // same drawing at the same size: nothing to redo
      v.measuredAt = w;
      sc = v.getBoundingClientRect().width / v.viewBox.baseVal.width || 1;
      const q = (c) => v.querySelector(c);
      v.road = q(".thread__road"); v.mask = q(".thread__mask");
      L = v.road.getTotalLength();
      const gap = 9 / sc; // 9px between dots on screen, whatever the drawing's scale
      v.querySelectorAll(".thread__road,.thread__tail").forEach((e) => (e.style.strokeDasharray = `0.01 ${gap}`));
      v.mask.style.strokeDasharray = `${L} ${L}`;
      dots = [];
      for (let s = 0; s <= L; s += gap) dots.push(v.road.getPointAtLength(s));
      v.B = { cx: +v.dataset.cx, cy: +v.dataset.cy, r: +v.dataset.r };
      bits = [...v.querySelectorAll(".bit")].map((el) => { const [x, y, z] = el.dataset.p.split(" ").map(Number); return { el, p: { x, y, z }, ch: el.textContent, flip: 0 }; });
    };
    // where the hero line leaves the drawing, and its length on screen, for the road below
    thread.exit = () => {
      if (!run) measure();
      if (!v) return null;
      const p = v.road.getPointAtLength(L), m = v.getScreenCTM();
      return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f, len: L * sc };
    };
    const frame = (t) => {
      begin();
      const spin = 1.7 * t * t / (t + 0.6); // eases up to speed
      if (t >= T1 && !launched) {
        // hand out the dots: left-most digits take the left-most dots
        launched = true;
        const order = bits.map((b) => ({ b, x: place(b.p, v.B, spin).x })).sort((a, c) => a.x - c.x);
        order.forEach(({ b }, j) => { b.dot = Math.round((j * (dots.length - 1)) / Math.max(1, bits.length - 1)); b.go = T1 + (SPREAD * b.dot) / dots.length; });
      }
      bits.forEach((b) => {
        if (!launched || t < b.go) {
          const q = place(b.p, v.B, spin), f = (q.z + 1) / 2;
          // now and then a digit flips (each at most once every 0.8s)
          if (t - b.flip > 0.8 && Math.random() < 0.01) { b.flip = t; b.ch = GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
          b.from = { x: q.x, y: q.y, k: 0.7 + 0.45 * f, o: 0.3 + 0.7 * f };
          return put(b, q.x, q.y, b.from.k, b.from.o);
        }
        const k = io(cl((t - b.go) / FLY)), d = dots[b.dot], a = b.from;
        put(b, a.x + (d.x - a.x) * k, a.y + (d.y - a.y) * k - Math.sin(Math.PI * k) * 16, a.k + (0.55 - a.k) * k, (a.o + (1 - a.o) * k) * (1 - cl((k - 0.8) / 0.2)));
      });
      // the line appears behind the landing digits
      if (launched) v.mask.style.strokeDashoffset = String(L * (1 - cl((t - T1 - FLY * 0.85) / SPREAD)));
    };
    // the line reels in from its start toward the far end (k: 0 to 1)
    thread.retract = (k) => { if (!v) return; v.mask.style.strokeDasharray = `${L} ${L + 40}`; v.mask.style.strokeDashoffset = String(-(L * k).toFixed(1)); };
    thread.idle = () => { TH.classList.remove("is-done"); TH.classList.add("is-idle"); if (v) v.mask.style.strokeDasharray = `${L} ${L}`; };
    const navword = document.querySelector(".navword");
    // "navigate" plays once with the cluster (or after 2.5s if the cluster is not on screen yet),
    // and again when the visitor replays
    const goNav = (again) => {
      if (!navword || (navword.classList.contains("is-go") && !again)) return;
      navword.classList.remove("is-go"); void navword.getBoundingClientRect(); navword.classList.add("is-go");
    };
    setTimeout(goNav, 2500);
    const done = () => {
      run = 0;
      TH.classList.remove("is-live");
      TH.classList.add("is-done");
      if (v) v.mask.style.strokeDashoffset = "0";
      if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
      replay.hidden = false;
      windDown();
    };
    const step = (now) => { const t = (now - t0) / 1000; if (t >= T1 + SPREAD + FLY + 0.1) return done(); frame(t); run = requestAnimationFrame(step); };
    const play = (user) => {
      if (run || flying || reduce.matches) return;
      measure();
      if (!v) return;
      launched = false;
      placeCanvas();
      v.mask.style.strokeDasharray = `${L} ${L}`;
      v.mask.style.strokeDashoffset = String(L);
      TH.classList.remove("is-done", "is-idle");
      document.documentElement.classList.add("intro-running");
      goNav(user === true);
      TH.classList.add("is-live");
      replay.hidden = true;
      t0 = performance.now();
      run = requestAnimationFrame(step);
    };
    TH.addEventListener("click", () => play(true));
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

  // A measuring tape for a list of cubic Bezier segments: samples them once, then answers
  // "where is the point s px along?" by lookup. (The browser's getPointAtLength is far slower
  // on a long winding path, and it froze phones for seconds when called thousands of times.)
  function track(segs) {
    const pts = [], cum = [];
    let len = 0, prev = null;
    segs.forEach(([a, b, c, e]) => {
      for (let k = prev ? 1 : 0; k <= 24; k++) {
        const t = k / 24, u = 1 - t;
        const q = { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * e.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * e.y };
        if (prev) len += Math.hypot(q.x - prev.x, q.y - prev.y);
        pts.push(q); cum.push(len); prev = q;
      }
    });
    const at = (s) => {
      if (!pts.length) return { x: 0, y: 0 };
      s = Math.max(0, Math.min(len, s));
      let lo = 0, hi = cum.length - 1;
      while (lo < hi - 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
      const f = (s - cum[lo]) / (cum[hi] - cum[lo] || 1), a = pts[lo], b = pts[hi];
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    };
    return { len, at };
  }

  // ---------- the village road: two sets of footprints, a grown-up's and a toddler's ----------
  // They walk down from the projects to the village, landing step by step as it scrolls into view.
  const vroad = document.querySelector(".vroad");
  if (vroad) {
    const NSV = "http://www.w3.org/2000/svg";
    let steps = [], vp = 0, layer = null;
    const shoe = (g, x, y, deg, k, cls) => {
      const fp = document.createElementNS(NSV, "g");
      fp.setAttribute("class", `v-print ${cls}`);
      fp.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${k})`);
      [[2.6, 0, 4.3, 2.3], [-4.6, 0, 2, 1.8]].forEach(([cx, cy, rx, ry]) => {
        const e = document.createElementNS(NSV, "ellipse");
        e.setAttribute("cx", cx); e.setAttribute("cy", cy); e.setAttribute("rx", rx); e.setAttribute("ry", ry);
        fp.appendChild(e);
      });
      g.appendChild(fp);
      return fp;
    };
    const lay = () => {
      const W = vroad.clientWidth, H = vroad.clientHeight;
      if (!W || !H) return;
      // the route, made at this screen size: from under the projects (right) down to the village (left),
      // swinging gently from side to side with wide, even bends
      const pts = [], wide = W >= 700, A = wide ? Math.min(150, W * 0.11) : W * 0.16;
      for (let k = 0; k <= 400; k++) {
        const t = k / 400;
        pts.push({ x: W * (0.72 - 0.6 * t) + A * Math.sin(t * (wide ? 3 : 2.5) * Math.PI), y: H * t });
      }
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      const len = cum[cum.length - 1];
      const at = (d) => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const a = pts[i - 1], b = pts[i]; return { p: a, ang: Math.atan2(b.y - a.y, b.x - a.x) }; };
      if (layer) layer.remove();
      layer = document.createElementNS(NSV, "svg");
      layer.setAttribute("class", "vroad__prints");
      layer.setAttribute("viewBox", `0 0 ${W} ${H}`);
      vroad.appendChild(layer);
      steps = [];
      const desk = W >= 700;
      // a footprint every `gap` px; `off(d)` is how far to the side of the path it walks at distance d
      const walk = (gap, k, cls, off, start) => {
        for (let d = start, n = 0; d <= len - 4; d += gap, n++) {
          const { p, ang } = at(d), foot = n % 2 ? 1 : -1;
          const nx = -Math.sin(ang), ny = Math.cos(ang), o = off(d) + foot * (k > 1 ? 4.5 : 2.6);
          const fp = shoe(layer, p.x + nx * o, p.y + ny * o, (ang * 180) / Math.PI + foot * 8, k, cls);
          steps.push({ el: fp, d });
        }
      };
      // me: a steady stride, a little sway
      walk(desk ? 34 : 28, desk ? 1.25 : 1.05, "v-print--big", (d) => -7 + 1.5 * Math.sin(d / 90), 8);
      // my toddler: short quick steps, drifting off to the side and back in, now and then close by
      walk(desk ? 19 : 16, desk ? 0.72 : 0.62, "v-print--small", (d) => (desk ? 13 : 11) + (desk ? 8 : 5) * Math.sin(d / 75 + 1) + 3 * Math.sin(d / 31), 14);
      steps.sort((a, b) => a.d - b.d);
      walkLen = len;
      if (done || reduce.matches) steps.forEach((s) => s.el.classList.add("is-on", "is-still"));
    };
    // once the path is in view, the two of us walk it: steps land in order over a few seconds
    let walkLen = 1, done = false, started = false;
    const go = () => {
      if (started || reduce.matches) return;
      started = true;
      const T = Math.min(7, Math.max(4.5, walkLen / 220)); // seconds for the whole walk
      let t0 = 0, i = 0;
      const tick = (now) => {
        t0 ||= now;
        const reach = ((now - t0) / 1000 / T) * walkLen;
        while (i < steps.length && steps[i].d <= reach) steps[i++].el.classList.add("is-on");
        if (i < steps.length) requestAnimationFrame(tick); else { done = true; setTimeout(tour, 600); }
      };
      requestAnimationFrame(tick);
    };
    // ...and on arrival, a walk up the village's main street: the skyline gives way to the street view,
    // which moves gently forward with a step-by-step bob, then back out to the skyline; the footprints fade.
    const village = document.querySelector(".writing__village"), view = village && village.querySelector(".street__view");
    const tour = () => {
      if (!village || !view || reduce.matches) return;
      village.classList.add("is-in");
      const T = 5.2, t0 = performance.now() + 900; // let the street draw in first
      const walkOn = (now) => {
        const t = Math.max(0, (now - t0) / 1000), k = Math.min(1, t / T), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const zoom = 1 + 0.55 * e, bob = Math.sin(t * Math.PI * 3.2) * 0.7 * (1 - Math.abs(2 * k - 1) ** 3);
        view.setAttribute("transform", `translate(0 ${bob.toFixed(2)}) translate(120 46) scale(${zoom.toFixed(4)}) translate(-120 -46)`);
        if (k < 1) return requestAnimationFrame(walkOn);
        // back out: the street fades, the skyline draws itself back in, the footprints go
        village.classList.remove("is-in");
        village.classList.add("is-back");
        vroad.classList.add("is-gone");
        setTimeout(() => view.removeAttribute("transform"), 1000);
      };
      requestAnimationFrame(walkOn);
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); go(); } }, { threshold: 0.35 });
      io.observe(vroad);
    } else go();
    if ("ResizeObserver" in window) new ResizeObserver(() => { if (!started || done) lay(); }).observe(vroad);
    lay();
  }


  // ---------- the road ----------
  const survey = document.querySelector(".survey");
  const svg = survey && survey.querySelector(".road__svg");
  if (!svg) return;
  let drawn = 0; // fraction of road drawn; only ever grows
  if (!reduce.matches) document.documentElement.classList.add("m-road");
  window.__mainReady = 1;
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
      pts.push({ x: ex.x - box.left, y: ex.y - box.top });
      // narrow screens: stay in the right margin past the hero text, then cross over to the left
      if (!desktop) pts.push({ x: ex.x - box.left, y: rel("top").b - 30 });
      // one wide loop around the "About me" heading. It comes in on the right side already
      // heading down and goes round clockwise. Wide screens: once round, out on the right side,
      // heading down. Narrow: a quarter more, out at the bottom heading left, onto the left-edge line.
      // It drifts down a little so the way out does not sit on the way in.
      const h = document.getElementById("about-title").getBoundingClientRect();
      const hx = h.left - box.left + h.width / 2, hy = h.top - box.top + h.height / 2;
      const rx = Math.min(h.width / 2 + (desktop ? 90 : 40), hx + box.left - 12), ry = h.height / 2 + (desktop ? 60 : 26);
      const turn = desktop ? 2 * Math.PI : 2.5 * Math.PI, n = desktop ? 24 : 30;
      for (let k = 0; k <= n; k++) {
        const u = k / n, th = u * turn;
        pts.push({ x: hx + rx * Math.cos(th), y: hy + ry * Math.sin(th) + u * 18 });
      }
      // narrow: straight onto the left-edge line, clear of the paragraph
      if (!desktop) pts.push({ x: sx + 4, y: hy + ry + 26 }, { x: sx, y: hy + ry + 70 });
      pts.push({ x: X(0.41, 6), y: ab.b - 10 }, { x: X(0.86, -4), y: rs.t + 40 }, { x: X(0.84, 5), y: (rs.t + 40) / 2 - 20 });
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
    // centripetal Catmull-Rom: stays smooth where far-apart points meet close ones (no kinks
    // or little overshoots going into and out of the loop)
    const seg = (i) => {
      const p0 = P[i], p1 = P[i + 1], p2 = P[i + 2], p3 = P[i + 3] || p2, f = (n) => n.toFixed(1);
      const dist = (a, b) => Math.max(1e-3, Math.hypot(b.x - a.x, b.y - a.y));
      const d1 = Math.sqrt(dist(p0, p1)), d2 = Math.sqrt(dist(p1, p2)), d3 = Math.sqrt(dist(p2, p3));
      const c = (k) => {
        const b1 = (d1 * d1 * p2[k] - d2 * d2 * p0[k] + (2 * d1 * d1 + 3 * d1 * d2 + d2 * d2) * p1[k]) / (3 * d1 * (d1 + d2));
        const b2 = (d3 * d3 * p1[k] - d2 * d2 * p3[k] + (2 * d3 * d3 + 3 * d3 * d2 + d2 * d2) * p2[k]) / (3 * d3 * (d3 + d2));
        return [b1, b2];
      };
      const [x1, x2] = c("x"), [y1, y2] = c("y");
      (i < seam ? segLink : segRoad).push([p1, { x: x1, y: y1 }, { x: x2, y: y2 }, p2]);
      return ` C ${f(x1)} ${f(y1)}, ${f(x2)} ${f(y2)}, ${f(p2.x)} ${f(p2.y)}`;
    };
    const segLink = [], segRoad = [];
    let dLink = `M ${pts[0].x} ${pts[0].y}`, d = `M ${pts[seam].x} ${pts[seam].y}`;
    for (let i = 0; i < pts.length - 1; i++) i < seam ? (dLink += seg(i)) : (d += seg(i));
    const tLink = track(segLink), tRoad = track(segRoad);

    // the stretch above the map lives in its own layer behind the page content
    let linkPx = 0; // this stretch's length, to keep the dot rhythm going into the map
    const layer = document.querySelector(".road-link");
    if (layer) layer.classList.toggle("is-gone", linkGone);
    if (layer && ex) {
      const m = layer.parentElement.getBoundingClientRect();
      layer.style.height = `${box.top - m.top + 2}px`;
      layer.replaceChildren();
      const lg = el("g", { transform: `translate(${box.left - m.left} ${box.top - m.top})` }, layer);
      // the route, measured once: a dot every 9px (the plane's contrail is drawn from these)
      const ml = (linkLen = tLink.len);
      const pts9 = [];
      for (let s = 0; s <= ml; s += 9) pts9.push(tLink.at(s));
      // the contrail: a short chain of dots behind the plane, fading out further back
      const TRAIL = desktop ? 340 : 230, K = Math.ceil(TRAIL / 9) + 1;
      const trail = Array.from({ length: K }, () => el("circle", { class: "r-dot", r: 1.6, cx: -99, cy: -99 }, lg));
      // a little plane flies at the head of it
      const plane = el("path", { class: "r-plane", d: "M11 0 L4 -1.5 L-1 -9 L-3.6 -9 L-0.6 -1.7 L-6.2 -1.5 L-8.6 -4.6 L-10.2 -4.6 L-8.8 0 L-10.2 4.6 L-8.6 4.6 L-6.2 1.5 L-0.6 1.7 L-3.6 9 L-1 9 L4 1.5 Z" }, lg);
      const top = box.top + scrollY, flyingNow = (f) => f > 0.001 && f < 1;
      setLink = (f) => {
        const s0 = ml * f, i0 = Math.floor(s0 / 9) - 1; // start one dot behind the plane's tail
        trail.forEach((c, j) => {
          const i = i0 - j, q = pts9[i];
          if (!flyingNow(f) || !q) return c.setAttribute("opacity", "0");
          c.setAttribute("cx", q.x.toFixed(1)); c.setAttribute("cy", q.y.toFixed(1));
          c.setAttribute("opacity", Math.max(0, 1 - (s0 - i * 9) / TRAIL).toFixed(2));
        });
        const p = tLink.at(s0), q = tLink.at(s0 + 2);
        plane.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI).toFixed(1)}) scale(${desktop ? 1.7 : 1.4})`);
        plane.style.opacity = flyingNow(f) ? "1" : "0";
        return top + p.y; // the plane's position on the page
      };
      setLink(linkF);
      linkPx = ml;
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
    center.style.strokeDashoffset = String(((ex ? ex.len : 0) + linkPx) % 9);

    // tick marks along the road, like a surveyor's chain
    length = tRoad.len;
    const step = desktop ? 54 : 44;
    const ticks = el("g", {}, g);
    for (let s = step; s < length; s += step) {
      const p = tRoad.at(s), q = tRoad.at(s + 1);
      const ang = Math.atan2(q.y - p.y, q.x - p.x);
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      const off = 6, len = (s / step) % 5 === 0 ? 7 : 4;
      el("line", { class: "r-tick", x1: p.x + nx * off, y1: p.y + ny * off, x2: p.x + nx * (off + len), y2: p.y + ny * (off + len) }, ticks);
    }

    // a couple of small marks beside the road
    const marks = desktop ? [[0.36, "olive"], [0.72, "lavender"]] : [];
    marks.forEach(([f, kind]) => {
      const p = tRoad.at(length * f);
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

    // how far down the page the road has got by each 8px of its length
    depth = [];
    for (let s = 0, m = -Infinity; s <= length; s += 8) { m = Math.max(m, tRoad.at(s).y); depth.push(m); }

    // where along the road each stop sits, so it can light up as the road reaches it
    const stopEls = [...survey.querySelectorAll(".stop")];
    let s0 = 0;
    pinAt = pins.map((p) => {
      let best = s0, bd = Infinity;
      for (let s = s0; s <= length; s += 3) {
        const q = tRoad.at(s), dd = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
        if (dd < bd) { bd = dd; best = s; }
        if (dd > bd + 4e4) break;
      }
      s0 = best;
      return best / length;
    });
    pinAt.forEach((f, i) => (pinAt[i] = { f, el: stopEls[i] }));

    // footprints instead of dots on the leg into any stop marked "walk" in content/road.json
    prints = [];
    pinAt.forEach(({ f, el: st }, i) => {
      if (!st || !st.hasAttribute("data-walk") || !i) return;
      const a = pinAt[i - 1].f * length + 14, b = f * length - 14;
      if (b <= a) return;
      // paper over the dots on this stretch
      const erase = el("path", { d, class: "r-erase" }, g);
      erase.style.strokeDasharray = `0 ${a} ${b - a} ${length}`;
      const gap = desktop ? 22 : 18, k = desktop ? 1.25 : 1;
      for (let s = a, n = 0; s <= b; s += gap, n++) {
        const p = tRoad.at(s), q = tRoad.at(s + 1);
        const ang = Math.atan2(q.y - p.y, q.x - p.x), side = n % 2 ? 1 : -1;
        const x = p.x - Math.sin(ang) * side * 4.5, y = p.y + Math.cos(ang) * side * 4.5;
        const deg = (ang * 180) / Math.PI + side * 7;
        // a shoe print pointing along the road: the sole, then the heel behind it
        const fp = el("g", { class: "r-print", transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${k})` }, g);
        el("ellipse", { cx: 2.6, cy: 0, rx: 4.3, ry: 2.3 }, fp);
        el("ellipse", { cx: -4.6, cy: 0, rx: 2, ry: 1.8 }, fp);
        prints.push({ f: s / length, el: fp });
      }
    });

    // a small traveller rides the tip of the road
    // the plane that flew down from the first screen carries on along the road, drawing it
    traveler = reduce.matches ? null : el("g", { class: "r-trav" }, svg);
    if (traveler) {
      el("path", { class: "r-plane", d: "M11 0 L4 -1.5 L-1 -9 L-3.6 -9 L-0.6 -1.7 L-6.2 -1.5 L-8.6 -4.6 L-10.2 -4.6 L-8.8 0 L-10.2 4.6 L-8.6 4.6 L-6.2 1.5 L-0.6 1.7 L-3.6 9 L-1 9 L4 1.5 Z", transform: `scale(${desktop ? 1.7 : 1.4})` }, traveler);
    }
    roadPath = tRoad;
    mask.style.strokeDasharray = `${length} ${length}`;
    shown = Math.min(shown, drawn);
    paint();
    update();
  }

  let prints = [], depth = [], roadOpen = false, cruise = 380;
  document.addEventListener("plane:landed", (e) => { if (e.detail && e.detail.speed) cruise = Math.max(260, Math.min(520, e.detail.speed)); roadOpen = true; update(); });
  let pinAt = [], traveler = null, roadPath = null, shown = 0, loop = 0;
  // shown eases toward drawn, so the pen keeps moving a moment after you stop scrolling
  function paint() {
    if (!mask) return;
    mask.style.strokeDashoffset = String(length * (1 - shown));
    pinAt.forEach(({ f, el }) => el && shown >= f - 0.004 && el.classList.add("has-road"));
    prints.forEach((p) => shown >= p.f && p.el.classList.add("is-on")); // each step lands as the road reaches it
    if (traveler && roadPath) {
      const p = roadPath.at(length * shown);
      const q = roadPath.at(length * shown + 2);
      traveler.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI).toFixed(1)})`);
      traveler.style.opacity = roadOpen && shown < 0.999 ? "1" : "0"; // lands at Nice
    }
  }
  // the road draws itself at a steady, unhurried pace (about 450px of road a second),
  // easing in as it reaches where it is going; a fast scroller sees it catch up a moment later
  let lastT = 0;
  function tick(now) {
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
    lastT = now;
    const gap = drawn - shown, behind = gap * length;
    const speed = behind > window.innerHeight * 1.2 ? 1100 : cruise; // px a second
    const max = (speed * dt) / Math.max(1, length);
    // steady speed; in the last 60px before where it is heading it slows to a gentle stop
    // (that is where it waits for the visitor to scroll on)
    const ease = behind < 60 ? Math.max(Math.abs(gap) * 0.08, (30 * dt) / Math.max(1, length)) : max;
    shown = Math.abs(gap) < 0.0002 ? drawn : shown + Math.sign(gap) * Math.min(Math.abs(gap), max, ease);
    paint();
    if (shown === drawn) { loop = 0; lastT = 0; } else loop = requestAnimationFrame(tick);
  }
  function update() {
    if (!mask) return;
    if (reduce.matches) { drawn = shown = 1; return paint(); }
    // the road only starts once the plane has landed at the top of it. If the intro is not
    // running (the visitor arrived further down, or it never started), it opens straight away.
    if (!roadOpen) {
      const intro = document.documentElement.classList.contains("intro-running");
      if (intro || survey.getBoundingClientRect().top > window.innerHeight) return;
      roadOpen = true;
    }
    // draw the road down to a line just below the bottom of the screen, wherever that falls on it
    const r = survey.getBoundingClientRect();
    const lineY = window.innerHeight * 0.92 - r.top;
    let lo = 0, hi = depth.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (depth[mid] <= lineY) lo = mid; else hi = mid - 1; }
    const f = depth.length ? (depth[lo] <= lineY ? (lo + 1) / depth.length : 0) : 0;
    drawn = Math.max(drawn, Math.min(1, f));
    if (!loop) loop = requestAnimationFrame(tick);
  }

  // each city draws itself in as soon as it comes into view, whether or not the road has got there yet
  if ("IntersectionObserver" in window) {
    // watch the sketch itself, and start when it is about a third of the way up the screen,
    // so every city draws in front of you rather than at (or below) the bottom edge
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.closest(".stop").classList.add("is-reached"); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -25% 0px" });
    survey.querySelectorAll(".stop .sky").forEach((sk) => seen.observe(sk));
  } else survey.querySelectorAll(".stop").forEach((st) => st.classList.add("is-reached", "has-road"));

  const schedule = (fn) => { let id = 0; return () => { cancelAnimationFrame(id); id = requestAnimationFrame(fn); }; };
  window.addEventListener("scroll", schedule(update), { passive: true });
  if ("ResizeObserver" in window) { const ro = new ResizeObserver(schedule(drawRoad)); ro.observe(survey); ro.observe(document.getElementById("main")); }
  else window.addEventListener("resize", schedule(drawRoad));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawRoad);
  drawRoad();
})();
