# Portfolio website brief

Build my personal portfolio website. I'm a product manager moving toward AI-powered, user-facing product roles, and the site is mainly for recruiters and hiring managers. It should be ready to deploy when you're done.

Work in this repo. My files go in these folders:
- `assets/cv/` for my CV (PDF)
- `assets/art/` for my doodles and watercolor files
- `content/` for the About text and project descriptions (markdown)

If a folder is empty, build with clearly marked placeholders and keep going.

## About me

- Name: Anna Corinna Schares (I go by Corinna)
- Role: Principal Product Manager, Data and AI, at Amadeus
- Languages: English, German, French
- Location shown on site: [Biot, France / open to the Bay Area. Pick one]
- Positioning: I turn fragmented data systems into governed, AI-ready foundations, and I'm moving closer to the end user to build AI-powered experiences people actually touch.
- My life and career are both winding roads. I've lived in Los Angeles, Vienna, San Francisco, New York, London, Paris, and now a village in the south of France. I've worked at start-ups, scale-ups, and large enterprises, across different industries.

## Concept

The site is a hand-drawn map of a winding road. The road is my career and my moves, and it ends in Biot, Provence, where my Substack "The Village Roadmap" lives.

Professional first, charming second. A recruiter should find my CV within two seconds, and the Provence touches should add warmth without slowing anyone down.

There is a second layer on purpose. I'm a data PM, and the site should hold two things in tension: a warm, hand-drawn village road on top, and a precise, quiet data layer underneath it, like a cartographer's survey notes under a watercolor map. The handmade part is the story. The data part is the craft. Neither should shout. Roughly 80 percent of the visual weight is handmade and warm, 20 percent is the precise layer.

## Site structure

Single page with anchor navigation, plus one page per project.

1. **Hero**: name, one-line positioning, two buttons (View projects, Download CV).
2. **About**: 120 to 150 words, first person, warm and a little dry. Text is in `content/about.md`.
3. **The Road So Far** (replaces a standard CV timeline). See the detailed spec below.
4. **Things I've built**: cards for each vibe-coded project. Each card has a name, a one-sentence description, the problem it solves, the tools I used, and a link or screenshot. Each case study page also includes a small "how the data flows" sketch in the same style as the rest of the site (hand-drawn arrows, monospace labels), showing what goes in, what structure it gets, and what comes out. Clicking a card opens a short case study page (problem, what I built, what I learned). Project content is in `content/projects/`.
5. **The Village Roadmap**: my Substack. I'm a product manager with a toddler and a 9-to-5, building a creative life on the side from a village in Provence. Include a short blurb, a subscribe button linking to [SUBSTACK URL], and cards for my 3 latest posts pulled from the Substack RSS feed at build time, with a graceful fallback if the feed fails.
6. **Contact**: email and LinkedIn only.

## The Road So Far: spec

One long winding road, drawn as inline SVG, runs down the page from my first stop to Biot, where it currently ends. Each stop is a village-sign style marker showing:

- the place (city, country) and the years I was there
- the role and company, with small tags for company type (start-up, scale-up, enterprise) and industry
- 2 to 3 short bullets, shown on tap or hover (tap to expand on mobile)

Rules:

- The road must also exist as a plain ordered list for screen readers and for anyone who wants the facts fast. Add a "Map view / Ledger view" toggle near the top (see the data layer below).
- A "Download CV (PDF)" button sits at the start of this section.
- Stops not tied to a job (where I studied or just lived) get a lighter marker than job stops.
- Where the road bends or forks, it should reflect real changes (company type, industry). Do not add editorial labels like "the pivot" unless I supply them.
- The last stop, Biot, is the destination marker and links to The Village Roadmap section.
- Keep the stop data in one file (`content/road.json` or similar) so I can edit it without touching the layout code. The road, the stats, and the ledger view below are all generated from this one file.

### The data layer (the road, measured)

All numbers here must be derived from the stops file or from standard city-center coordinates. Never invent a figure.

- **Survey details on the road.** Between stops, show small monospace annotations like a field notebook: the approximate distance between the two cities (great-circle, computed from city-center coordinates) and the years spent at the earlier stop. Each stop marker also shows its coordinates in small type (for example `43.63° N, 7.10° E`).
- **Road stats strip** near the top of the section, computed from the stops file: number of cities, number of countries, number of languages (3), number of company types worked in, total distance of the road. Present it as a quiet row of small figures, not a dashboard.
- **Ledger view.** Replace the plain "Switch to simple list" toggle with "Map view / Ledger view". Ledger view shows the same stops as a clean, sortable table (place, years, role, company, type, industry). Same data, two renderings: the watercolor road and the precise table. This is also the accessible version.

### My stops, in order

Fill in what's known, leave the rest as placeholders.

| # | Place | Years | Role and company | Company type | Industry | Bullets |
|---|-------|-------|------------------|--------------|----------|---------|
| 1 | Los Angeles, California | [ADD] | [ADD or "grew up / studied"] | | | |
| 2 | Vienna, Austria | [ADD] | [ADD] | | | |
| 3 | San Francisco, California | [ADD] | [ADD] | | | |
| 4 | New York City | [ADD] | [ADD] | | | |
| 5 | London, UK | [ADD] | Impact.com / Trackonomics | [ADD] | [ADD] | [ADD] |
| 6 | Paris, France | [ADD] | [ADD] | | | |
| 7 | Biot / south of France | [ADD] | Principal PM, Amadeus | enterprise | travel tech | [ADD] |

If a role or company belongs to a stop but isn't listed, add it to that stop. Some stops may have more than one role. If the CV in `assets/cv/` answers a placeholder, use it.

## Content rules

- Do not invent metrics, titles, dates, or outcomes. If something is missing, leave a clearly marked placeholder like `[ADD METRIC]` and list every placeholder at the end.
- Do not put my phone number or home address anywhere on the site.
- Write in plain, human language. No filler phrases, no em dashes, no "passionate about", no "leveraging", no "in today's fast-paced world".
- Keep my copy as written. If you think a line should change, suggest it in your final message instead of editing it.

## Projects to include

For each: name, what it does, who it's for, tools, link, screenshot.

1. Multilingual Catalog Generator: turns artisan photos and rough French descriptions into multilingual listings for Etsy, Pinterest, and Instagram.
2. [Project 2]
3. [Project 3]

## Design

- The road is the main visual idea. On desktop it meanders left and right as you scroll, with stops alternating sides. On mobile it runs down the left edge in a single column. The path draws itself once as you scroll and respects `prefers-reduced-motion`. A thin dotted version of the same path runs between the other sections, so the whole page reads as one map.
- Small marks along the road (olive branches, a lavender sprig, a tiny village sign) use MY artwork from `assets/art/` where I provide it, and simple SVG linework otherwise. Do NOT generate fake hand-drawn art or AI illustrations. Leave clearly marked spaces for my doodles and watercolor (header banner, section dividers, project card corners).
- Palette: plum `#3E1A2D` for text and the survey layer, burgundy `#7D1D1A` for the road, links, and markers, parchment `#D8CCB0` for the background. Optional light parchment `#EFE8D8` for reading-heavy cards. Follow `brand-guidelines.md` for the full rules. No pure black or white, no extra accent colors. Keep text contrast at WCAG AA or better.
- Type: a characterful serif for headings and a clean sans for body text. A handwritten font only for small annotations like margin notes and captions, never body text.
- Very subtle paper grain on the background, nothing heavy.
- The precise layer: a faint hairline coordinate grid behind the road (like a survey sheet), small tick marks along the road, and a monospace font for annotations, coordinates, and stats. Use the same ink color as the text at low opacity. The hand-drawn road sits on top of the grid and slightly breaks its lines, which is the visual tension I want. Keep it subtle enough that it reads as texture first and data second.
- Type: add one monospace font (for example IBM Plex Mono or JetBrains Mono) for the data layer only. Three fonts total: serif headings, sans body, mono annotations. The handwritten font stays limited to small notes.
- Small touches of village language are welcome in labels ("Stops along the way", "Things I've made"), but nav labels stay obvious: About, Road, Projects, Writing, Contact.
- Responsive, mobile first, fast, accessible: real headings, alt text, keyboard navigable.
- Basic SEO, plus Open Graph title and image so links look good on LinkedIn.

## Tech

- Stack: [plain HTML/CSS/JS, or Astro. Plain is fine and easiest to host.]
- Must deploy for free on [Vercel / Netlify / GitHub Pages].
- No heavy frameworks or animation libraries.

## How to work

1. Read this brief and check which of my files exist in `assets/` and `content/`.
2. Ask me up to 5 questions if anything is unclear. Then build.
3. Build the road section first and show it to me, since it is the riskiest part to get right. Then build the rest.
4. When done, give me: the file structure, how to run it locally, how to deploy it, and the list of placeholders I still need to fill.
