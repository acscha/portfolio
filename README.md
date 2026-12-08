# Corinna Schares, portfolio

A single-page portfolio with one page per project. It is plain HTML, CSS and JS, built by a small Node script that has no dependencies.

## Where things live

```
content/
  site.json          name, role, email, LinkedIn, CV path, site URL, Substack URL and blurb
  road.json          every stop on the road, the results strip and each role's headline result. The map and ledger are built from this file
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
src/thread.mjs       the hero: the cluster of digits and the dotted line, written at build time
netlify.toml         Netlify build settings
.github/workflows/refresh-substack.yml   optional daily rebuild for fresh Substack cards
```

To add a project, copy one of the files in `content/projects/`. The number at the start of the file name sets the order and is dropped from the URL.

Anything written in `[SQUARE BRACKETS]` shows on the site as a highlighted placeholder, so gaps are easy to spot. To list every remaining gap:

```bash
grep -rn "\[ADD\|\[PROJECT\|\[SUBSTACK" content
```

## The hero

The first screen opens with a turning ball of tangled thread with 0s, 1s and data symbols strung along it. Two hands take the loose ends and pull it out straight, a single file of 0s and 1s dances along the thread, and the digits settle into the dotted line that a small plane then follows down the page to the road. It plays once and takes about 8 seconds; "replay" plays it again. With reduced motion turned on, or without JavaScript, the still data ball shows with the dotted line leading away from it. The still drawing is made in `src/thread.mjs`; the animation is in `src/main.js`.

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
