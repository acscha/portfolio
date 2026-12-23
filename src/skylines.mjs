// Single-line skyline sketches, one per stop id. viewBox 0 0 240 100, ground at y 88.
// Replace any of them with your own drawing: assets/art/skyline-<stop id>.(svg|png|webp)
// Each value is a list of path "d" strings drawn with one thin pen. A part that moves when the
// visitor points at the sketch is wrapped in T(kind, "x y", d): kind picks the movement (see
// .sk-* in styles.css) and "x y" is the point it turns or swells about.
const T = (c, o, d) => ({ c, o, d });

const birds = (pts) => pts.map(([x, y, s = 1]) => `M${x} ${y} q ${2.5 * s} ${-2.5 * s} ${5 * s} 0 q ${2.5 * s} ${-2.5 * s} ${5 * s} 0`).join(" ");
const cloud = (x, y, w = 26) => `M${x} ${y} h${w} M${x + 4} ${y} c 0 -5 7 -6 9 -2 c 2 -5 10 -4 10 2`;
const windows = (x0, y0, cols, rows, dx = 4, dy = 6, w = 2) => {
  let d = "";
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) d += `M${x0 + c * dx} ${y0 + r * dy} h${w} `;
  return d.trim();
};
const water = (x, y, w) => `M${x} ${y} c 4 -1.5 8 1.5 12 0 s 8 1.5 12 0 M${x + w - 22} ${y + 4} c 4 -1.5 7 1.5 11 0`;

export const SKYLINES = {
  "los-angeles": [
    // the hills and the sign
    "M30 88 C 44 66, 66 60, 88 70 C 96 66, 104 68, 110 74",
    "M48 72 v-4 M52 71 v-4 M56 70 v-4 M60 69 v-4 M64 69 v-4 M68 69 v-4 M72 70 v-4",
    // palm, left
    "M22 88 C 23 76, 20 64, 24 48",
    T("palm", "24 48", "M24 48 c -7 -3 -13 0 -16 5 M24 48 c 7 -4 13 -3 16 2 M24 48 c -3 -7 -10 -10 -15 -8 M24 48 c 3 -8 10 -10 14 -7 M24 48 c 0 -6 -2 -10 -5 -12 M20 70 h4 M20 62 h5 M21 55 h4"),
    // downtown
    "M100 88 V64 h12 V88",
    "M112 88 V50 h12 V88",
    "M126 88 V30 c 0 -3 14 -3 14 0 V88 M126 40 h14 M128 30 l2 -5 h6 l2 5 M133 25 v-5",
    "M142 88 V44 h12 V88",
    "M156 88 V58 h10 V88",
    "M166 88 V68 h8 V88",
    // palm, right
    "M210 88 C 211 78, 209 70, 212 58",
    T("palm", "212 58", "M212 58 c -6 -2 -11 0 -13 4 M212 58 c 6 -3 11 -2 13 2 M212 58 c -2 -6 -8 -8 -12 -6 M212 58 c 2 -6 8 -8 11 -5"),
    // a low sun
    T("sun", "188 34", "M188 34 m -8 0 a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0"),
    // details
    windows(103, 70, 2, 3) + " " + windows(115, 56, 2, 5) + " " + windows(129, 46, 3, 6, 3.6),
    windows(145, 50, 2, 6) + " " + windows(159, 64, 2, 3),
    T("birds", "0 0", birds([[170, 24], [182, 18, 0.7]])),
  ],
  vienna: [
    // Karlskirche: columns and dome
    "M12 88 V56 M20 88 V56 M10 56 h12 M12 62 h8",
    "M26 88 V68 h30 V88 M28 68 C 28 50, 54 50, 54 68 M41 53 v-7 M39 46 h4 M24 68 h34 M30 88 V76 c 0 -4 6 -4 6 0 V88",
    "M60 88 V56 M68 88 V56 M58 56 h12 M60 62 h8",
    // St. Stephen's
    "M82 88 V52 L87 46 L92 8 L97 46 L102 52 V88 M92 8 v-4",
    "M102 64 L125 52 L148 64 V88",
    "M106 62 l6 -3 l6 3 l6 -3 l6 3 l6 -3 l6 3 l6 -3",
    "M108 70 l6 -3 l6 3 l6 -3 l6 3 l6 -3 l6 3",
    // Riesenrad
    "M182 56 m -26 0 a 26 26 0 1 0 52 0 a 26 26 0 1 0 -52 0",
    "M182 56 m -4 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0",
    T("wheel", "182 56", "M182 30 V82 M156 56 H208 M164 38 L200 74 M200 38 L164 74"),
    "M174 88 L182 56 L190 88 M176 80 h12",
    // details
    "M88 64 v8 M96 64 v8 M90 78 c 0 -3 4 -3 4 0 v10 M87 40 h10 M88 30 h8 M90 20 h4",
    T("wheel", "182 56", "M182 30 m -2 -4 h4 v4 h-4 z M208 56 m 0 -2 h4 v4 h-4 z M182 82 m -2 0 h4 v4 h-4 z M156 56 m -4 -2 h4 v4 h-4 z"),
    "M222 88 c -6 -10 -4 -20 4 -24 c 8 4 10 14 4 24 M226 88 v-10",
    T("birds", "0 0", birds([[120, 26], [132, 20, 0.7]])),
  ],
  "san-francisco": [
    // the hills behind the bay
    "M120 64 C 134 56, 150 58, 166 64",
    // Golden Gate
    "M2 72 H156",
    "M36 88 V28 M44 88 V28 M36 38 h8 M36 50 h8 M36 62 h8 M38 28 v-3 h4 v3",
    "M106 88 V28 M114 88 V28 M106 38 h8 M106 50 h8 M106 62 h8 M108 28 v-3 h4 v3",
    "M2 58 Q 24 66 40 30 Q 75 82 110 30 Q 128 64 156 60",
    "M52 50 V72 M60 57 V72 M68 61 V72 M76 63 V72 M84 61 V72 M92 57 V72 M100 50 V72 M14 63 V72 M24 56 V72 M124 50 V72 M134 58 V72 M144 60 V72",
    // Transamerica pyramid
    "M174 88 L184 16 L194 88 M180 56 h-3 M188 56 h3 M184 16 v-6",
    // Coit Tower on its hill
    "M198 88 C 204 80, 222 78, 238 84",
    "M214 80 V52 h8 V80 M213 52 h10 M215 52 v-3 h6 v3 M216 58 v6 M220 58 v6",
    // details
    T("water", "0 0", water(4, 80, 90) + " " + water(60, 84, 80)),
    "M178 70 h12 M180 78 h8 M182 40 h4 M181 48 h6",
    T("cloud", "0 0", cloud(130, 22, 24) + " " + cloud(60, 14, 20)),
    T("birds", "0 0", birds([[200, 30], [210, 24, 0.7]])),
  ],
  "new-york": [
    // Liberty, on her island
    "M6 88 h22 M12 88 v-8 h10 v8 M14 80 L17 58 L20 80 M17 58 v-4 M14.5 53 l2.5 1.5 l2.5 -1.5 M20 66 L25 52 M24 52 l1 -3 l1 3",
    "M34 88 V64 h14 V88",
    // One WTC
    "M56 88 L61 26 H75 L80 88 M68 26 V8 M61 26 L68 88 M75 26 L68 88",
    "M84 88 V60 h14 V88",
    // Empire State
    "M104 88 V54 h4 V44 h4 V34 h10 V44 h4 V54 h4 V88 M117 34 V20 M117 20 v-10 M115 24 h4",
    "M134 88 V70 h12 V88",
    // Chrysler
    "M152 88 V48 h18 V88",
    "M152 48 C 152 38, 170 38, 170 48 M155 43 C 156 35, 166 35, 167 43 M158 38 C 159 31, 163 31, 164 38 M161 32 V12",
    "M178 88 V56 h12 V88 M178 56 l6 -5 l6 5",
    // Brooklyn Bridge, the near tower
    "M200 88 V62 h14 V88 M203 88 V74 c 0 -4 3 -4 3 0 V88 M208 88 V74 c 0 -4 3 -4 3 0 V88 M214 64 Q 226 80 238 82 M200 64 Q 196 70 192 72",
    // details
    windows(37, 68, 3, 3) + " " + windows(87, 64, 3, 4) + " " + windows(107, 58, 4, 5, 4, 6, 1.6),
    windows(155, 54, 4, 5, 4, 6, 2) + " " + windows(181, 60, 2, 4) + " " + windows(137, 74, 2, 2),
    "M219 70 V80 M224 74 V82 M229 77 V82",
    T("birds", "0 0", birds([[86, 30], [96, 24, 0.7]])),
  ],
  london: [
    // Elizabeth Tower
    "M40 88 V40 h16 V88 M40 54 h16 M40 70 h16",
    "M48 46 m -4 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0",
    "M40 40 L44 32 h8 L56 40 M44 32 L48 14 L52 32 M48 14 v-4",
    // Parliament
    "M56 88 V60 h10 V54 h4 V60 h12 V66 h8 V88 M14 88 V68 h26 M18 68 v-4 M24 68 v-4 M30 68 v-4 M36 68 v-4",
    // The Shard
    "M98 88 L108 14 L118 88 M108 14 l2 -5 M104 50 L112 50 M102 66 L114 66",
    // London Eye
    "M152 50 m -30 0 a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0",
    "M152 50 m -5 0 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0",
    T("wheel", "152 50", "M152 20 V80 M122 50 H182 M131 29 L173 71 M173 29 L131 71"),
    "M144 88 L152 50 L160 88",
    // Tower Bridge
    "M198 88 V54 L202 46 L206 54 V88 M220 88 V54 L224 46 L228 54 V88",
    "M206 58 H220 M206 62 H220 M188 76 Q 213 69 238 76 M200 60 h4 M222 60 h4",
    // details
    windows(59, 68, 3, 3) + " " + windows(17, 74, 6, 2) + " " + "M46 60 v6 M50 60 v6 M46 76 v6 M50 76 v6",
    T("wheel", "152 50", "M152 20 m -2 -4 h4 v4 h-4 z M182 50 m 0 -2 h4 v4 h-4 z M152 80 m -2 0 h4 v4 h-4 z M122 50 m -4 -2 h4 v4 h-4 z M173 29 m 0 -4 h4 v4 h-4 z M131 29 m -4 -4 h4 v4 h-4 z"),
    T("water", "0 0", water(100, 84, 40) + " " + water(186, 82, 48)),
    T("cloud", "0 0", cloud(66, 22, 22)),
  ],
  paris: [
    // Arc de Triomphe
    "M22 58 h36 M24 54 h32 V58 M24 54 V58 M24 50 h32 v4",
    "M24 88 V58 M56 88 V58 M24 88 h9 V74 C 33 65, 47 65, 47 74 V88 h9 M28 62 h6 M46 62 h6",
    // Eiffel Tower
    "M96 88 C 106 70, 110 50, 114 22 L118 6 L122 22 C 126 50, 130 70, 140 88",
    "M104 66 h28 M110 44 h16 M114 24 h8 M118 6 v-4",
    "M104 88 C 108 76, 128 76, 132 88",
    "M106 66 L113 44 M130 66 L123 44 M110 44 L120 66 M126 44 L116 66 M113 44 L117 24 M123 44 L119 24",
    // Haussmann block
    "M156 88 V66 l6 -6 h22 l6 6 V88",
    "M162 74 h4 M172 74 h4 M182 74 h4 M162 82 h4 M172 82 h4 M182 82 h4 M168 60 v-4 M180 60 v-4 M156 70 h34",
    // Sacre-Coeur on its hill
    "M196 88 C 204 82, 230 82, 238 88",
    "M204 84 V70 h20 V84 M206 70 C 206 56, 222 56, 222 70 M214 58 v-6 M212 52 h4 M200 84 V74 c 0 -5 4 -5 4 0 M224 74 c 0 -5 4 -5 4 0 V84",
    // details
    "M70 88 c -4 -2 -6 -8 -2 -12 c 0 -6 8 -8 11 -3 c 5 -1 8 4 6 8 c 2 4 -2 8 -7 7 M74 88 v-6",
    "M146 88 c -4 -2 -5 -8 -1 -11 c 1 -5 8 -6 10 -2 c 4 0 6 5 3 8 M149 88 v-6",
    T("cloud", "0 0", cloud(150, 26, 24)),
    T("birds", "0 0", birds([[60, 30], [70, 25, 0.7]])),
  ],
  nice: [
    // the Alps behind the bay
    "M4 50 l14 -12 l8 6 l12 -14 l10 9 l9 -7 l14 12",
    // Castle Hill, its tower and the waterfall
    "M150 88 C 158 62, 176 40, 196 38 C 214 38, 226 56, 238 70",
    "M190 38 V26 h8 V38 M189 26 h10 M191 26 v-2 M194 26 v-2 M197 26 v-2",
    "M206 46 c 1 8 -1 14 1 22 M209 46 c 1 8 -1 14 1 22",
    // Hotel Negresco and its dome
    "M70 88 V54 h38 V88 M70 62 h38 M76 54 V48 c 0 -10 14 -10 14 0 V54 M83 40 v-4 M82 36 h2",
    "M96 54 V50 h8 V54",
    // the buildings along the Promenade
    "M36 88 V62 h16 V88 M52 88 V68 h14 V88 M112 88 V64 h14 V88 M128 88 V70 h14 V88",
    // palms on the Promenade
    "M20 88 C 21 78, 19 70, 22 58",
    T("palm", "22 58", "M22 58 c -6 -2 -11 0 -13 4 M22 58 c 6 -3 11 -2 13 2 M22 58 c -2 -6 -8 -8 -12 -6 M22 58 c 2 -6 8 -8 11 -5"),
    "M146 88 C 147 80, 145 74, 148 64",
    T("palm", "148 64", "M148 64 c -5 -2 -9 0 -11 3 M148 64 c 5 -3 9 -2 11 2 M148 64 c -2 -5 -6 -7 -10 -5 M148 64 c 2 -5 6 -7 9 -4"),
    // a blue chair on the Promenade
    "M168 88 l3 -8 h8 M171 80 l-3 -8 M176 80 l2 8",
    // the sea and a small boat
    T("water", "0 0", "M176 96 c 4 -1.5 8 1.5 12 0 s 8 1.5 12 0 s 8 1.5 12 0 M30 96 c 4 -1.5 8 1.5 12 0 s 8 1.5 12 0"),
    T("boat", "198 95", "M190 93 h16 l-3 3 h-10 z M198 93 v-9 l6 7"),
    // details
    windows(74, 66, 8, 3, 4, 7, 2) + " " + windows(39, 68, 3, 3) + " " + windows(115, 70, 3, 2) + " " + windows(55, 74, 3, 2) + " " + windows(131, 76, 3, 1),
    T("sun", "128 30", "M128 30 m -8 0 a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0"),
    T("birds", "0 0", birds([[96, 24], [106, 18, 0.7]])),
  ],
  // a typical Provence hill village (for The Village Roadmap section, not a stop)
  village: [
    // the hill
    "M6 88 C 40 86, 58 62, 100 52 S 176 56, 214 88",
    // olive tree
    "M26 86 C 27 80, 24 76, 26 70 M26 76 c 3 -2 5 -4 6 -8",
    "M26 70 c -10 0 -14 -8 -8 -12 c 0 -8 10 -10 14 -4 c 6 -4 14 0 12 6 c 6 4 2 12 -6 10 c -2 2 -8 2 -12 0",
    // stone houses with low tiled roofs, climbing the hill
    "M58 76 V66 l7 -4 l7 4 V73",
    "M72 68 V58 l8 -4 l8 4 V62",
    "M88 60 V48 l7 -4 l7 4 V55",
    // the church and its bell tower, with a wrought-iron bell cage on top
    "M102 54 V40 h18 V53 M100 40 l11 -6 l11 6",
    "M120 53 V22 h11 V50 M120 30 h11",
    "M120 22 C 120 13, 131 13, 131 22 M125.5 14.5 v-6 M123.5 10 h4 M125.5 22 v-4",
    // more houses down the far side
    "M131 50 V43 l7 -4 l7 4 V53",
    "M145 56 V48 l8 -4 l8 4 V62",
    "M161 66 V58 l7 -4 l7 4 V72",
    // cypresses
    "M188 86 C 184 72, 186 58, 190 50 C 194 58, 196 72, 192 86",
    "M201 86 C 198 76, 200 66, 203 60 C 206 66, 208 76, 205 86",
    // lavender in the foreground
    "M38 88 l-2 -7 M40 88 v-8 M42 88 l2 -7 M50 88 l-2 -7 M52 88 v-8 M54 88 l2 -7 M62 88 l-2 -7 M64 88 v-8 M66 88 l2 -7",
    // details: shutters, the bell tower arch, birds (the sun is its own drawing, laid over at 222,26: see .sun)
    "M62 70 h2 M76 62 h2 M82 62 h2 M92 54 h2 M107 46 v4 M115 46 v4 M124 36 v-3 a1.5 1.5 0 0 1 3 0 v3 M135 47 h2 M149 52 h2 M155 52 h2 M165 62 h2",
    T("birds", "0 0", birds([[150, 22], [162, 16, 0.7]])),
  ],
};

// Baseline with small looped ends, like a continuous-line sketch.
export const GROUND = "M3 88 c 5 0 6 -2 11 -2 s 6 2 11 2 H215 c 5 0 6 -2 11 -2 s 6 2 11 2";
export const GROUND_DOTS = [[3, 88], [237, 88]];
// A small heart drawn into the line, for the last stop.
export const HEART = T("heart", "228 84", "M228 80 c -2 -3 -7 -2 -6 2 c 1 3 6 6 6 6 c 0 0 5 -3 6 -6 c 1 -4 -4 -5 -6 -2");
