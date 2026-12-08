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
  // skipIntro: the visitor has gone on ahead (scrolled or jumped to the road) while the intro is
  // still playing, so it wraps up at once and the road opens. tookOver: they have touched the page.
  let skipIntro = () => {}, tookOver = false;
  ["wheel", "touchstart", "keydown", "mousedown"].forEach((e) => window.addEventListener(e, () => { tookOver = true; }, { passive: true }));
  function windDown() {
    if (flying) return;
    flying = true;
    tookOver = false; // only what the visitor does from here on counts as going on ahead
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
    let t0 = 0, y = from, handed = false, last = 0, tail = 0;
    // One continuous line: the plane takes off at once from the end of the first-screen line, and
    // the line's far end follows it (quicker than the plane) until only a short contrail is left.
    const ex0 = thread.exit && thread.exit(), heroPx = ex0 ? ex0.len : 0;
    const cruise = linkLen / (D * (1 - 0.15 / 2)), TRAILPX = innerWidth >= 820 ? 340 : 230;
    const quit = () => { follow = false; };
    const evs = ["wheel", "touchstart", "keydown", "mousedown"];
    evs.forEach((e) => window.addEventListener(e, quit, { passive: true, once: true }));
    const tick = (now) => {
      t0 ||= now;
      const r = (now - t0) / 1000, dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const k = cl(r / D);
      // ease in, then cruise at a steady speed into the road (no stopping: the road plane carries on at this speed)
      const A = 0.15, fk = k < A ? (k * k) / (2 * A) / (1 - A / 2) : (k - A / 2) / (1 - A / 2);
      linkF = Math.max(linkF, fk);
      // the tail: distance along (first-screen line + flight path); it gains on the plane, easing in
      const head = heroPx + linkF * linkLen;
      tail = Math.max(tail, Math.min(tail + cruise * 2.4 * Math.min(1, r / 0.8) * dt, head - TRAILPX));
      thread.retract && thread.retract(heroPx ? cl(tail / heroPx) : 1);
      const tip = setLink(linkF, tail - heroPx);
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
    const TILT = 0.38, GLYPHS = "0101010101{}[]<>#%/=:+"; // match src/thread.mjs
    // The sequence (seconds): a turning ball of tangled thread with the data strung along it; two
    // hands take the loose ends and pull it out straight; a single file of 0s and 1s dances along
    // the thread; the digits settle into the dots of the dotted line (which the plane then follows).
    const T3 = 2.2, T4 = 3.1, T5 = 5.7, TD = 6.2, T6 = 7.3;
    const NY = 900; // points along the yarn
    let v = null, run = 0, t0 = 0, bits = [], L = 0, sc = 1, yarn = [], line = [];
    // turn a point of the unit ball by the spin angle, then lean it toward the viewer
    const turn = (p, a) => {
      const c = Math.cos(a), s = Math.sin(a), x = p.x * c + p.z * s, z0 = -p.x * s + p.z * c;
      return { x, y: p.y * Math.cos(TILT) - z0 * Math.sin(TILT), z: p.y * Math.sin(TILT) + z0 * Math.cos(TILT) };
    };
    // perspective: nearer points sit further out and look bigger
    const proj = (q, cx, cy, r) => { const k = 3.2 / (3.2 - q.z); return { x: cx + r * q.x * k, y: cy + r * q.y * k, k, z: q.z }; };
    // the yarn: one thread wound round and round a ball (a circle whose plane keeps turning)
    const windYarn = () => {
      yarn = [];
      for (let i = 0; i < NY; i++) {
        const t = i / (NY - 1), u = t * Math.PI * 2 * 24, al = t * Math.PI * 2 * 3.3 + 0.4, be = t * Math.PI * 2 * 5.7;
        const r = 0.86 + 0.14 * Math.sin(t * 41 + 1.3) * Math.sin(t * 13);
        let x = Math.cos(u), y = Math.sin(u), z = 0;
        [y, z] = [y * Math.cos(al) - z * Math.sin(al), y * Math.sin(al) + z * Math.cos(al)];
        [x, z] = [x * Math.cos(be) + z * Math.sin(be), -x * Math.sin(be) + z * Math.cos(be)];
        yarn.push({ x: x * r, y: y * r, z: z * r });
      }
    };
    // A hand pinching the thread: a black pen outline with a white fill and a few crease lines.
    // The pinch (thumb tip meeting index tip) is at 0,0; the forearm runs off down and to the left.
    // Mirrored for the other hand. The shape is filled "evenodd", so the gap inside the pinch stays open.
    const HAND =
      "M-198 138 C-168 102-134 66-106 44 C-93 36-75 37-60 34 C-40 30-18 18-4 8 C0 5 3 1 0-1" + // forearm, heel of the hand, underside of the thumb, thumb tip
      " C-8 0-22 6-34 8 C-42 9-48 6-50 0 C-52-10-44-20-32-20 C-20-20-8-10 0-1" + // round the gap: top of the thumb, the web, underside of the index finger
      " C5-3 5-9 0-13 C-10-24-24-36-40-42 L-46-46" + // index fingertip and its top edge, back to the knuckles
      " C-34-52-18-64-6-76 C0-83-8-93-17-88 C-32-78-48-66-58-58" + // middle finger
      " C-50-68-38-86-30-98 C-25-107-35-115-43-107 C-54-92-64-78-72-64" + // ring finger
      " C-68-76-63-90-60-103 C-58-112-69-117-73-108 C-79-92-84-78-87-64" + // little finger
      " C-96-44-112-20-128 4 C-150 36-190 80-232 118 Z"; // back of the hand, wrist, forearm
    const CREASES = "M-44-40 C-50-32-53-22-52-11 M-61 33 C-53 27-45 19-41 10 M-110 40 C-115 32-121 22-126 12 M-52-55 C-56-50-60-44-62-38 M-66-61 C-70-56-74-50-76-44 M-6-9 C-9-12-13-14-17-13";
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
      // the finished line, as points, for the thread to settle onto
      line = [];
      for (let i = 0; i < NY; i++) line.push(v.road.getPointAtLength((L * i) / (NY - 1)));
      if (!yarn.length) windYarn();
      v.B = { cx: +v.dataset.cx, cy: +v.dataset.cy, r: +v.dataset.r };
      bits = [...v.querySelectorAll(".bit")].map((el) => { const [x, y, z] = el.dataset.p.split(" ").map(Number); return { el, p: { x, y, z }, ch: el.textContent, flip: 0 }; });
      // each symbol's place on the yarn (spread evenly along it, in a shuffled order)
      // each symbol sits on the thread, evenly spaced along it. Every few symbols one is a "keeper":
      // those are the 0s and 1s left in single file once the thread is pulled straight (about one per 12px).
      // (spaced for the straight thread between the two hands, which is shorter than the final line)
      const W0 = v.viewBox.baseVal.width, reach0 = 126 * (W0 > 900 ? 1 : W0 < 500 ? 0.56 : 0.8);
      const span = (Math.min(W0 - reach0, W0 * 0.93) - Math.max(reach0, W0 * 0.07)) * sc;
      const every = Math.max(1, Math.ceil(bits.length / (span / 11)));
      bits.forEach((b, j) => { b.at = Math.round((j / (bits.length - 1)) * (NY - 1)); b.keep = j % every === 0; if (b.keep) b.ch = j % (2 * every) ? "1" : "0"; });
    };
    // where the hero line leaves the drawing, and its length on screen, for the road below
    thread.exit = () => {
      if (!run) measure();
      if (!v) return null;
      const p = v.road.getPointAtLength(L), m = v.getScreenCTM();
      return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f, len: L * sc, per: 9 + 0.01 * sc }; // per: the exact dot spacing on screen (9px gap + the 0.01 dash)
    };
    let hands = null;
    const frame = (t) => {
      begin();
      const B = v.B, W = v.viewBox.baseVal.width, m = dpr * sc, wide = W > 900, small = W < 500;
      const lerp = (a, b, k) => a + (b - a) * k;
      const spin = 0.2 + 0.8 * t;
      const hin = io(cl((t - T3) / (T4 - T3))), pull = io(cl((t - T4) / (T5 - T4))), out = cl((t - TD) / (T6 - TD));
      const lift = Math.sin(t * 1.7) * 4 * (1 - pull); // it floats a little
      const cy = B.cy - 6 + lift, rBall = B.r * (small ? 0.8 : 0.86) * (1 - 0.3 * pull);

      // a soft shadow under the ball: this is what makes it sit in space
      const sh = (1 - pull) * 0.2, sr = rBall * (0.78 - lift / 60);
      if (sh > 0.01) {
        ctx.setTransform(m, 0, 0, m * 0.2, m * B.cx, m * (B.cy + rBall * 1.1 + 8));
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sr);
        g.addColorStop(0, `rgba(36,33,29,${sh})`); g.addColorStop(1, "rgba(36,33,29,0)");
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, sr, 0, 7); ctx.fill(); ctx.fillStyle = ink;
      }

      // where the hands pinch the thread: in beside the ball, then apart
      const hs = wide ? 1 : small ? 0.56 : 0.8, reach = 126 * hs;
      const inL = B.cx - rBall * 1.08 - 4, inR = B.cx + rBall * 1.08 + 4;
      const xl = lerp(lerp(inL - 70, inL, hin), Math.max(reach, W * 0.07), pull), xr = lerp(lerp(inR + 70, inR, hin), Math.min(W - reach, W * 0.93), pull);
      const hy = cy + 6 * (1 - pull);
      // how far each point of the thread has been pulled out of the ball: the ends go first
      const tau = 0.2 * hin + 0.8 * pull, oe = io(out);
      const P = new Array(NY);
      for (let i = 0; i < NY; i++) {
        const u = i / (NY - 1), d = 1 - Math.abs(2 * u - 1), k = io(cl((tau - 0.8 * d) / 0.2));
        const q = proj(turn(yarn[i], spin), B.cx, cy, rBall);
        // pulled out: on the straight thread between the two hands (with a little slack until it is taut)
        let lx = lerp(xl, xr, u), ly = hy + Math.sin(Math.PI * u) * 10 * (1 - pull);
        if (oe > 0) { lx = lerp(lx, line[i].x, oe); ly = lerp(ly, line[i].y, oe); } // then onto the final line
        P[i] = { x: lerp(q.x, lx, k), y: lerp(q.y, ly, k), z: lerp(q.z, 1, k), k, pk: q.k };
      }
      const dots = cl((t - TD - 0.5) / 0.6); // at the end the digits and thread become the dotted line

      // the thread: there from the start, drawn back to front in depth bands (far = thinner and fainter).
      // Quieter while the data sits on it in the ball; clearer once the hands arrive.
      ctx.setTransform(m, 0, 0, m, 0, 0);
      ctx.strokeStyle = ink; ctx.lineJoin = ctx.lineCap = "round";
      const yarnA = (0.55 + 0.45 * hin) * (1 - dots);
      const bands = [[-2, -0.45, 0.2, 0.9], [-0.45, 0, 0.36, 1.1], [0, 0.45, 0.6, 1.4], [0.45, 2, 0.9, 1.7]];
      if (yarnA > 0.01) for (const [z0, z1, al, lw] of bands) {
        ctx.beginPath();
        // (runs of neighbouring segments are joined into one line: cheaper to draw)
        for (let i = 0, on = false; i < NY - 1; i++) { const a = P[i], c = P[i + 1], z = (a.z + c.z) / 2; if (z >= z0 && z < z1) { if (!on) ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); on = true; } else on = false; }
        ctx.globalAlpha = al * yarnA; ctx.lineWidth = lw; ctx.stroke();
      }
      if (dots > 0) {
        ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y);
        for (let i = 3; i < NY; i += 3) ctx.lineTo(P[i].x, P[i].y);
        ctx.lineTo(P[NY - 1].x, P[NY - 1].y);
        ctx.setLineDash([0.01, 9 / sc]); ctx.globalAlpha = dots; ctx.lineWidth = 3.2; ctx.stroke(); ctx.setLineDash([]);
      }

      // the data, strung along the thread. In the ball: far symbols smaller and fainter. Pulled out:
      // only the keepers stay, a single file of 0s and 1s that dances along the thread, then shrinks into the dots.
      if (dots < 1) {
        const list = [];
        for (let j = 0; j < bits.length; j++) {
          const b = bits[j], p = P[b.at], f = (p.z + 1) / 2, k = p.k;
          if (!b.keep && k >= 0.34) continue;
          if (t - b.flip > 0.7 && Math.random() < 0.012) { b.flip = t; b.ch = b.keep ? (b.ch === "0" ? "1" : "0") : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
          const inBallK = (0.5 + 0.75 * f) * p.pk * 0.92, inBallO = 0.16 + 0.84 * f * f;
          const dance = Math.sin(t * 7 + j * 0.9) * 3.2 * k * (1 - dots);
          const kk = b.keep ? lerp(inBallK, lerp(0.5 + 0.45 * pull, 0.3, dots), k) : inBallK * (1 - 0.4 * k); // smaller while the thread is still bunched up
          const o = b.keep ? lerp(inBallO, 1, k) * (1 - dots) : inBallO * (1 - cl(k * 3)); // the rest are gone before the thread straightens
          // a white halo keeps each digit readable where it sits on the thread
          if (o > 0.01) list.push([p.z, b, p.x, p.y - (b.keep ? 0 : 0) + dance, kk, o, b.keep ? k : 0]);
        }
        list.sort((a, c) => a[0] - c[0]); // far to near, so near symbols sit on top
        for (const e of list) {
          if (e[6] > 0.3) { ctx.setTransform(m, 0, 0, m, 0, 0); ctx.globalAlpha = e[6] * (1 - dots); ctx.fillStyle = hands ? hands.paper : "#fff"; ctx.beginPath(); ctx.arc(e[2], e[3], 5.2 * e[4], 0, 7); ctx.fill(); ctx.fillStyle = ink; }
          put(e[1], e[2], e[3], e[4], e[5]);
        }
      }

      // the hands, on top
      hands ||= { hand: new Path2D(HAND), creases: new Path2D(CREASES), paper: getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#fff" };
      const ha = hin * (1 - cl(out / 0.4));
      if (ha > 0.01) {
        const letGo = cl(out / 0.4) * 14; // they open away as they let go
        for (const [x, flip] of [[xl - letGo, 1], [xr + letGo, -1]]) {
          ctx.setTransform(m * hs * flip, 0, 0, m * hs, m * x, m * (hy + letGo * 0.6));
          // the forearm fades out along its length instead of ending in a hard edge
          const fade = (c) => { const g = ctx.createLinearGradient(-130, 62, -212, 134); g.addColorStop(0, c); g.addColorStop(1, c + "00"); return g; };
          ctx.globalAlpha = ha;
          ctx.lineCap = ctx.lineJoin = "round";
          ctx.fillStyle = fade(hands.paper.length === 7 ? hands.paper : "#ffffff"); ctx.fill(hands.hand, "evenodd");
          ctx.strokeStyle = fade("#1b1a19"); ctx.lineWidth = 1.7 / hs; ctx.stroke(hands.hand);
          ctx.lineWidth = 1.2 / hs; ctx.stroke(hands.creases);
        }
        ctx.fillStyle = ink; ctx.strokeStyle = ink;
      }
      ctx.globalAlpha = 1;
    };
    // the line reels in from its start toward the far end (k: 0 to 1)
    thread.retract = (k) => { if (!v || TH.classList.contains("is-rest")) return; v.mask.style.strokeDasharray = `${L} ${L + 40}`; v.mask.style.strokeDashoffset = String(-(L * k).toFixed(1)); };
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
    const step = (now) => { const t = (now - t0) / 1000; if (t >= T6 + 0.05) return done(); frame(t); run = requestAnimationFrame(step); };
    const play = (user) => {
      if (run || flying || reduce.matches) return;
      measure();
      if (!v) return;
      placeCanvas();
      v.mask.style.strokeDasharray = `${L} ${L}`;
      v.mask.style.strokeDashoffset = String(L);
      TH.classList.remove("is-done", "is-idle", "is-rest");
      document.documentElement.classList.add("intro-running");
      goNav(user === true);
      TH.classList.add("is-live");
      replay.hidden = true;
      t0 = performance.now();
      run = requestAnimationFrame(step);
    };
    skipIntro = () => {
      if (flying) { linkF = 1; return; } // the flight's own loop lands the plane on its next frame
      if (!run) return;
      cancelAnimationFrame(run);
      run = 0;
      TH.classList.remove("is-live");
      if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
      replay.hidden = false;
      linkF = 1; linkGone = true;
      const layer = document.querySelector(".road-link");
      if (layer) layer.classList.add("is-gone");
      thread.idle();
      document.documentElement.classList.remove("intro-running");
      document.dispatchEvent(new CustomEvent("plane:landed", { detail: {} }));
    };
    // once the plane has gone and the first screen has scrolled away, the finished dotted line
    // comes back (what the data became), so a visitor who scrolls back up does not find an empty space
    let heroOn = true;
    const rest = () => { if (!heroOn && TH.classList.contains("is-idle")) { TH.classList.remove("is-idle"); TH.classList.add("is-rest"); if (v) { v.mask.style.strokeDasharray = `${L} ${L}`; v.mask.style.strokeDashoffset = "0"; } } };
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => { heroOn = e[0].isIntersecting; rest(); }).observe(TH);
    const idle0 = thread.idle;
    thread.idle = () => { idle0(); rest(); };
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
    if (!survey) return; // project pages have no road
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
      else pts.push({ x: ex.x - box.left - 8, y: ex.y - box.top + 50 }, { x: ex.x - box.left - 70, y: ex.y - box.top + 130 }); // carry on down, then a wide turn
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
      const per = ex.per || 9, phase = (per - (ex.len % per)) % per; // the first-screen line's last dot is ex.len % per before the join
      for (let s = phase; s <= ml; s += 9) pts9.push(tLink.at(s));
      // the contrail: a short chain of dots behind the plane, fading out further back
      const TRAIL = desktop ? 340 : 230, K = 130; // enough dots for the long tail just after take-off
      const trail = Array.from({ length: K }, () => el("circle", { class: "r-dot", r: 1.6, cx: -99, cy: -99 }, lg));
      // a little plane flies at the head of it
      const plane = el("path", { class: "r-plane", d: "M11 0 L4 -1.5 L-1 -9 L-3.6 -9 L-0.6 -1.7 L-6.2 -1.5 L-8.6 -4.6 L-10.2 -4.6 L-8.8 0 L-10.2 4.6 L-8.6 4.6 L-6.2 1.5 L-0.6 1.7 L-3.6 9 L-1 9 L4 1.5 Z" }, lg);
      const top = box.top + scrollY, flyingNow = (f) => f < 1 && (f > 0.001 || flying); // visible from the instant of take-off
      // tl: where the tail is, in px along this path (negative while it is still on the first screen)
      setLink = (f, tl) => {
        const s0 = ml * f, i0 = Math.floor((s0 - phase) / 9); // dots run right up under the plane, so there is never a gap behind it
        if (tl === undefined) tl = s0 - TRAIL;
        trail.forEach((c, j) => {
          const i = i0 - j, q = pts9[i], d = phase + i * 9 - tl;
          if (!flyingNow(f) || !q || d <= 0) return c.setAttribute("opacity", "0");
          c.setAttribute("cx", q.x.toFixed(1)); c.setAttribute("cy", q.y.toFixed(1));
          c.setAttribute("opacity", Math.min(1, d / (TRAIL * 0.85)).toFixed(2)); // solid near the plane, fading toward the tail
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
    // the plane reaching a stop pops in its marker and starts its skyline drawing
    pinAt.forEach(({ f, el }) => el && shown >= f - 0.004 && el.classList.add("has-road", "is-reached"));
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
    // the plane keeps pace with scrolling: cruising speed when it is close, faster the further it is behind
    const speed = Math.max(cruise, Math.min(1600, behind * 2.4)); // px a second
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
      if (survey.getBoundingClientRect().top > window.innerHeight) return;
      if (intro) { if (tookOver) skipIntro(); return; } // skipIntro lands the plane, which opens the road
      roadOpen = true;
    }
    // draw the road down to a line just below the bottom of the screen, wherever that falls on it
    const r = survey.getBoundingClientRect();
    const lineY = window.innerHeight * 0.7 - r.top; // the plane flies to about two thirds of the way down the screen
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
    // safety net only: if a sketch gets to the top third of the screen before the plane has reached it, draw it anyway
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.closest(".stop").classList.add("is-reached"); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -68% 0px" });
    survey.querySelectorAll(".stop .sky").forEach((sk) => seen.observe(sk));
  } else survey.querySelectorAll(".stop").forEach((st) => st.classList.add("is-reached", "has-road"));

  // Belt and braces: the observer above can miss a city when the page is moved by script (the
  // plane's auto-scroll), so on every scroll also check each unreached sketch's position directly.
  const reachCheck = () => {
    const line = window.innerHeight * 0.32;
    survey.querySelectorAll(".stop:not(.is-reached) .sky").forEach((sk) => {
      const r = sk.getBoundingClientRect();
      if (r.height && r.top < line && r.bottom > 0) sk.closest(".stop").classList.add("is-reached");
    });
  };
  window.addEventListener("scroll", reachCheck, { passive: true });
  document.addEventListener("plane:landed", reachCheck);

  const schedule = (fn) => { let id = 0; return () => { cancelAnimationFrame(id); id = requestAnimationFrame(fn); }; };
  window.addEventListener("scroll", schedule(update), { passive: true });
  if ("ResizeObserver" in window) { const ro = new ResizeObserver(schedule(drawRoad)); ro.observe(survey); ro.observe(document.getElementById("main")); }
  else window.addEventListener("resize", schedule(drawRoad));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawRoad);
  drawRoad();
})();
