# Corinna Schares, portfolio

A single-page portfolio with one page per project. It is plain HTML, CSS and JS, built by a small Node script that has no dependencies.

## Where things live

```
content/
  site.json          name, role, email, LinkedIn, CV path, site URL, Substack URL and blurb
  road.json          every stop on the road. The map, stats strip and ledger are all built from this file
  about.md           About section text
  projects/*.md      one file per project (front matter = card fields, body = case study)
assets/
  cv/                your CV PDF (see README inside)
  art/               your doodles and watercolors, picked up by file name (see README inside)
  og.png             LinkedIn / social preview image (1200 x 630)
  favicon.svg
src/
  styles.css         all styles; palette tokens at the top
  main.js            road drawing, Map/Ledger toggle, sortable ledger, stop notes
build.mjs            reads content/, fetches the Substack RSS, writes dist/
scripts/serve.mjs    local preview server
scripts/og.html      source for og.png
scripts/trace-tangle.py   turns your scribble scan into assets/art/tangle.svg (npm run trace)
src/thread.mjs       the hero thread: finished road, signs and tangle, written at build time
netlify.toml         Netlify build settings
.github/workflows/refresh-substack.yml   optional daily rebuild for fresh Substack cards
```

To add a project, copy one of the files in `content/projects/`. The number at the start of the file name sets the order and is dropped from the URL.

Anything written in `[SQUARE BRACKETS]` shows on the site as a highlighted placeholder, so gaps are easy to spot. To list every remaining gap:

```bash
grep -rn "\[ADD\|\[PROJECT\|\[SUBSTACK" content
```

## The hero tangle

The hero opens with a scribble of burgundy thread that pulls straight into the road. Until you add yours, it uses a plain geometric placeholder loop, and the site shows a `[PLACEHOLDER TANGLE]` note under it.

To swap in your own drawing:

1. Draw a scribble in pen or thread on plain white paper. Darker ink and a plain background trace best. Leave two loose ends.
2. Scan it or photograph it straight on, in good light, and crop to the drawing.
3. Save it as `assets/art/tangle.png` (or `tangle.jpg`).
4. Trace it into one continuous line (needs Python 3 with Pillow and numpy, a one-time `python3 -m pip install pillow numpy`):

```bash
npm run trace
```

5. Rebuild the site:

```bash
npm run build
```

The trace writes `assets/art/tangle.svg`. Open it in a browser to check it looks like your drawing before you rebuild. If it does not, try a cleaner scan (darker line, plainer paper). The hero picks up `tangle.svg` automatically and the placeholder note disappears.

The animation plays once, after the fonts load, and takes 3 seconds. Visitors who have reduced motion turned on, or no JavaScript, see the finished road straight away.

## Run it locally

Needs Node 18 or newer.

```bash
npm run dev
```

Then open http://localhost:8080. After editing content, stop the server and run `npm run dev` again.

## Deploy on Netlify (free)

1. Push this folder to a GitHub repository.
2. In Netlify: Add new site > Import an existing project > pick the repo. The settings come from `netlify.toml` (build command `node build.mjs`, publish directory `dist`).
3. Set `siteUrl` in `content/site.json` to the final address (for example the Netlify URL or your own domain). LinkedIn needs it to find the preview image.
4. Optional, to keep the Substack cards fresh: create a Netlify build hook, save it as the GitHub secret `NETLIFY_BUILD_HOOK`, and the included workflow rebuilds the site every morning.

The Substack feed is fetched at build time. If the fetch fails, the build uses the last successful fetch (`content/.substack-cache.json`, commit it), and if there is none, it shows a single "Read the latest posts on Substack" card.
