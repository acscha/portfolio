# Brand guidelines: Corinna Schares portfolio

## The idea

I make maps of messy things.

At work, that means semantic layers, metadata, and AI-readiness: the surveying that lets people and machines find their way through a data landscape. In my own life, it means a winding career, seven places lived, and a village in Provence. The brand holds both under one image: a hand-drawn map with a precise survey underneath.

The data is the craft. The hand-drawn part is the story. Neither shouts.

## Tagline

**Turning messy data into something you can navigate.**

Use it as the hero line, the LinkedIn headline, the page description, and the Open Graph text. Do not shorten or reword it. If a shorter version is needed for a tight space, use my name and title alone and skip the tagline.

"Scenic route" is a feeling the site carries (the winding road, the detours), not a phrase to print. It may appear once in a small annotation or caption if it fits, never in the tagline.

## Positioning in one paragraph

Principal Product Manager for data and AI, moving toward user-facing, AI-powered products. I take fragmented data systems and make them governed, trustworthy, and easy to find your way around, then I build small things that put that structure in people's hands. The handmade work shows how I think about people. The data work shows how I think about systems.

## Voice

- Warm, precise, a little wry.
- Plain sentences. Short paragraphs. An occasional deadpan aside.
- First person, present tense where possible.
- Specific over impressive. A real detail beats an adjective.
- Humor is understated. If a joke needs explaining, cut it.

Avoid: "passionate about", "leveraging", "unlock", "journey" used as a metaphor for itself, "in today's fast-paced world", stacked adjectives, and em dashes. No invented metrics, ever. If a number is not real and sourced, leave a placeholder.

Examples:

- Yes: "I spent three years making sure two teams meant the same thing by 'conversion.'"
- No: "I am passionate about leveraging data to drive impactful outcomes."

## Visual system

### Proportion

About 80 percent handmade and warm, 20 percent precise. When in doubt, the handmade layer leads and the data layer annotates.

### Color

Three core colors, taken from my palette swatch (hex values read by eye from the image, so check them with an eyedropper against the original and correct if needed):

| Name | Hex | Role |
|------|-----|------|
| Plum | `#3E1A2D` | Text, grid lines, the survey layer, dark sections |
| Burgundy | `#7D1D1A` | The road, links, stop markers, buttons, key highlights |
| Parchment | `#D8CCB0` | Page background, cards, paper grain base |

Derived tints, for use only where the core three are too heavy:

| Name | Hex | Role |
|------|-----|------|
| Light parchment | `#EFE8D8` | Card surfaces and large text-heavy areas, if the core parchment feels too dark for reading |
| Faded plum | `#3E1A2D` at 12 to 20 percent opacity | Hairline grid, dividers, tick marks |

Rules:

- Plum on parchment and burgundy on parchment both pass WCAG AA for body text. Confirm the final values with a contrast checker when building.
- Burgundy is the single accent. Do not add a second bright color.
- No pure black and no pure white anywhere.
- Handmade art (watercolor, doodles) can bring in other colors, since it is mine. The interface itself stays in these three plus the tints.

### Type

- **Headings:** a characterful serif.
- **Body:** a clean sans.
- **Annotations and data:** one monospace font, for coordinates, distances, stats, and plate labels only.
- **Handwritten font:** margin notes and captions only, never body text.

Three working fonts plus one handwritten accent. No more.

### The two layers

1. **Handmade layer.** The winding road, doodles, watercolor, small marks like olive branches and lavender sprigs. Uses my own artwork wherever I supply it. Simple SVG linework otherwise.
2. **Precise layer.** A faint hairline coordinate grid behind the road, tick marks, monospace annotations, real coordinates and computed distances. Same ink as the text, low opacity.

The hand-drawn road sits on top of the grid and slightly breaks its lines. That small collision is the signature of the brand.

### Handmade rule

No AI-generated illustration and no fake hand-drawn art. Handmade means made by hand. If I have not supplied a piece, leave a clearly marked space for it, or use plain SVG linework that makes no claim to be hand-drawn.

## The road

The road is the main motif and the organizing structure of the site.

- It runs from Los Angeles through Vienna, San Francisco, New York, London, and Paris, and ends in Biot.
- Each stop is a small village-sign marker with place, years, role, and tags for company type and industry.
- Under each stop sit quiet survey details: coordinates, and the distance to the next stop.
- A Ledger view shows the same stops as a clean table. Same data, two renderings.
- Stats are computed from the stops file, never invented: cities, countries, languages, company types, total distance.

## Projects as plates

Each project is presented like a plate from a field guide or old atlas.

- A hand-drawn illustration of the thing leads.
- A figure number and a short title beneath it.
- Small labeled callouts in the monospace font, for example: "1. photo in", "2. attributes extracted", "3. listing out".
- A one-sentence description and the tools used, in body text.
- Case study pages carry a small "how the data flows" sketch in the same style.

The art leads. The data labels annotate. Projects should read as a collection, not a list of apps.

## The mark

A monogram where the "C" or a single wandering line is the road. It doubles as the favicon. Keep it one color, simple enough to draw by hand, and readable at 16 pixels.

## Where the brand shows up

| Place | What carries the brand |
|-------|------------------------|
| Hero | Name, title, tagline, the first bend of the road |
| About | Voice, one personal detail, one deadpan line |
| Road | The full map, survey details, Ledger toggle |
| Projects | Plates with callouts |
| Village Roadmap | Warmest section, most handwritten touches, latest posts |
| Contact | Plain and short, small mark |
| Page title and sharing card | Name, title, tagline |

A recruiter should find the CV in two seconds. If a brand element slows that down, it goes.

## Accessibility and performance

- Every decorative element has empty alt text. Every meaningful image has real alt text.
- The road animation draws once and respects reduced-motion settings.
- Ledger view is the accessible equivalent of the map and is reachable by keyboard.
- No heavy libraries. The page should feel fast on a phone.

## Open decisions

- Confirm the exact hex values of the three core colors with an eyedropper on the original swatch.
- Font choices for the serif, sans, monospace, and handwritten roles.
- Whether projects get a shared sub-line (for example, "small things, well organized") or stay under the main tagline only.
- The monogram sketch.
