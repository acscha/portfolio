// Packs the built site (dist/) into one self-contained HTML file for a claude.ai Artifact preview.
// Case studies become in-page views (#case-<slug>). Run after `node build.mjs`:
//   node scripts/artifact.mjs <out.html>
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist");
const out = process.argv[2] || path.join(ROOT, "dist-artifact/index.html");

const home = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
const css = fs.readFileSync(path.join(DIST, "styles.css"), "utf8");
const js = fs.readFileSync(path.join(DIST, "main.js"), "utf8");
const fonts = [...home.matchAll(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]+>/g)].map((m) => m[0]).join("\n");

const between = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)) + b.length);
let body = home.slice(home.indexOf("<body"), home.lastIndexOf("</body>"));
body = body.replace(/^<body[^>]*>/, "");

const projDir = path.join(DIST, "projects");
const slugs = fs.existsSync(projDir) ? fs.readdirSync(projDir) : [];
const cases = slugs
  .map((slug) => {
    const page = fs.readFileSync(path.join(projDir, slug, "index.html"), "utf8");
    let art = between(page, '<article class="case wrap">', "</article>");
    art = art
      .replace('<article class="case wrap">', `<article class="case wrap case-view" id="case-${slug}" hidden>`)
      .replace(/href="\.\.\/\.\.\/#([\w-]+)"/g, 'href="#$1"')
      .replace(/href="\.\.\/\.\.\/projects\/([\w-]+)\/"/g, 'href="#case-$1"')
      .replace(/<h1>/, "<h2 class=\"case__title\">").replace(/<\/h1>/, "</h2>");
    return art;
  })
  .join("\n");

body = body
  .replace(/href="projects\/([\w-]+)\/"/g, 'href="#case-$1"')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "")
  .replace("</main>", `${cases}\n</main>`);

const extraCss = `
/* artifact preview */
.topbar { top: env(safe-area-inset-top, 0px); }
body::before { content: ""; position: fixed; inset: 0 0 auto; height: env(safe-area-inset-top, 0px); z-index: 30; background: var(--paper); }
.case__title { font-size: clamp(2.2rem, 6vw, 3.4rem); margin-bottom: 14px; }
body.is-case main > section, body.is-case main > .trail { display: none; }
`;

const router = `
(() => {
  const views = [...document.querySelectorAll(".case-view")];
  function route() {
    const id = location.hash.slice(1);
    const view = views.find((v) => v.id === id);
    views.forEach((v) => (v.hidden = v !== view));
    document.body.classList.toggle("is-case", !!view);
    if (view) window.scrollTo(0, 0);
    else if (id) { const t = document.getElementById(id); if (t) t.scrollIntoView(); }
  }
  window.addEventListener("hashchange", route);
  route();
})();`;

const html = `<title>Corinna Schares</title>
${fonts}
<style>
${css}
${extraCss}
</style>
${body}
<script>
${js}
${router}
</script>
`;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`Wrote ${out} (${(html.length / 1024).toFixed(1)} KB, ${slugs.length} case studies)`);
