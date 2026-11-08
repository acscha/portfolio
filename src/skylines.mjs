// Single-line skyline sketches, one per stop id. viewBox 0 0 240 100, ground at y 88.
// Replace any of them with your own drawing: assets/art/skyline-<stop id>.(svg|png|webp)
// Each value is a list of path "d" strings drawn with one thin pen.

export const SKYLINES = {
  "los-angeles": [
    // hills
    "M38 88 C 50 72, 70 70, 84 82",
    // palm, left
    "M28 88 C 29 76, 26 66, 29 52",
    "M29 52 c -6 -3 -12 -1 -15 4 M29 52 c 6 -4 12 -3 15 2 M29 52 c -3 -6 -9 -9 -14 -8 M29 52 c 3 -7 9 -9 13 -7 M29 52 c 0 -5 -2 -9 -5 -11",
    // downtown
    "M86 88 V66 h12 V88",
    "M98 88 V52 h12 V88",
    "M114 88 V30 c 0 -3 14 -3 14 0 V88 M114 40 h14 M116 30 l2 -5 h6 l2 5",
    "M132 88 V46 h12 V88 M135 54 h6 M135 62 h6",
    "M148 88 V60 h11 V88",
    // palm, right
    "M206 88 C 207 79, 205 72, 207 62",
    "M207 62 c -5 -2 -10 0 -12 3 M207 62 c 5 -3 10 -2 12 2 M207 62 c -2 -5 -7 -7 -11 -6 M207 62 c 2 -5 7 -7 10 -5",
  ],
  vienna: [
    // Karlskirche: columns and dome
    "M14 88 V58 M20 88 V58 M12 58 h10",
    "M26 88 V68 h30 V88 M28 68 C 28 50, 54 50, 54 68 M41 53 v-7 M39 46 h4",
    "M60 88 V58 M66 88 V58 M58 58 h10",
    // St. Stephen's
    "M84 88 V52 L88 46 L92 10 L96 46 L100 52 V88 M90 66 v8 M94 66 v8 M92 10 v-4",
    "M100 64 L124 52 L148 64 V88",
    "M106 61 l6 -3 l6 3 l6 -3 l6 3 l6 -3 l6 3",
    // Riesenrad
    "M178 58 m -26 0 a 26 26 0 1 0 52 0 a 26 26 0 1 0 -52 0",
    "M178 58 m -4 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0",
    "M178 32 V84 M152 58 H204 M160 40 L196 76 M196 40 L160 76",
    "M170 88 L178 58 L186 88",
  ],
  "san-francisco": [
    // Golden Gate
    "M4 72 H152",
    "M38 88 V30 M44 88 V30 M38 40 h6 M38 54 h6",
    "M108 88 V30 M114 88 V30 M108 40 h6 M108 54 h6",
    "M4 58 Q 26 66 41 31 Q 76 82 111 31 Q 128 64 152 60",
    "M56 50 V72 M66 57 V72 M76 60 V72 M86 57 V72 M96 50 V72 M20 62 V72",
    // Transamerica pyramid
    "M176 88 L186 18 L196 88 M182 56 h-3 M190 56 h3 M186 18 v-6",
    // Coit Tower on its hill
    "M200 88 C 206 80, 222 78, 236 84",
    "M214 80 V52 h8 V80 M213 52 h10 M215 52 v-3 h6 v3",
  ],
  "new-york": [
    // Liberty
    "M14 88 v-8 h8 v8 M16 80 L18 60 L20 80 M18 60 v-4 M16 55 l2 1 l2 -1 M20 66 L24 54 M23 54 h2",
    "M34 88 V66 h14 V88",
    // One WTC
    "M60 88 L64 28 H76 L80 88 M70 28 V12",
    "M84 88 V62 h14 V88",
    // Empire State
    "M104 88 V56 h4 V46 h4 V36 h10 V46 h4 V56 h4 V88 M117 36 V20 M117 20 v-8",
    "M134 88 V70 h12 V88",
    // Chrysler
    "M152 88 V48 h18 V88",
    "M152 48 C 152 38, 170 38, 170 48 M155 43 C 156 35, 166 35, 167 43 M158 38 C 159 31, 163 31, 164 38 M161 32 V14",
    "M178 88 V58 h12 V88",
    "M196 88 V68 h16 V88",
  ],
  london: [
    // Elizabeth Tower
    "M42 88 V40 h16 V88 M42 54 h16",
    "M50 46 m -4 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0",
    "M42 40 L46 32 h8 L58 40 M46 32 L50 16 L54 32 M50 16 v-4",
    // Parliament
    "M58 88 V62 h10 V56 h4 V62 h12 V66 h8 V88",
    // The Shard
    "M98 88 L108 16 L118 88 M108 16 l2 -5",
    // London Eye
    "M154 52 m -30 0 a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0",
    "M154 52 m -5 0 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0",
    "M154 22 V82 M124 52 H184 M133 31 L175 73 M175 31 L133 73",
    "M146 88 L154 52 L162 88",
    // Tower Bridge
    "M200 88 V56 L204 48 L208 56 V88 M220 88 V56 L224 48 L228 56 V88",
    "M208 60 H220 M208 64 H220 M192 76 Q 214 70 236 76",
  ],
  paris: [
    // Arc de Triomphe
    "M24 58 h32 M26 54 h28 V58 M26 54 V58",
    "M26 88 V58 M54 88 V58 M26 88 h8 V74 C 34 66, 46 66, 46 74 V88 h8",
    // Eiffel Tower
    "M98 88 C 108 70, 112 50, 116 22 L120 8 L124 22 C 128 50, 132 70, 142 88",
    "M106 66 h28 M112 44 h16 M120 8 v-4",
    "M106 88 C 110 76, 130 76, 134 88",
    // Haussmann block
    "M158 88 V66 l6 -6 h22 l6 6 V88",
    "M164 74 h4 M174 74 h4 M184 74 h4 M164 82 h4 M174 82 h4 M184 82 h4 M170 60 v-4 M182 60 v-4",
    // Sacre-Coeur
    "M204 88 V70 h20 V88 M206 70 C 206 56, 222 56, 222 70 M214 58 v-6 M212 52 h4",
  ],
  biot: [
    // hill the village sits on
    "M10 88 C 40 84, 62 62, 96 56 S 166 60, 196 88",
    // olive tree
    "M30 86 C 31 80, 28 76, 30 70",
    "M30 70 c -10 0 -14 -8 -8 -12 c 0 -8 10 -10 14 -4 c 6 -4 14 0 12 6 c 6 4 2 12 -6 10 c -2 2 -8 2 -12 0",
    // houses climbing the hill
    "M74 64 V54 h12 V60",
    "M86 56 V48 l7 -6 l7 6 V56",
    "M100 54 V46 h12 V55",
    "M112 50 l6 -5 l6 5 V56",
    // bell tower
    "M128 56 V22 h12 V56 M128 22 L134 13 L140 22 M132 34 v-4 a 2 2 0 0 1 4 0 v4 M134 13 v-4",
    "M140 56 V48 h12 V58 M152 52 l6 -5 l6 5 V62",
    // cypresses
    "M198 86 C 194 72, 196 58, 200 50 C 204 58, 206 72, 202 86",
    "M211 86 C 208 76, 210 66, 213 60 C 216 66, 218 76, 215 86",
  ],
};

// Baseline with small looped ends, like a continuous-line sketch.
export const GROUND = "M3 88 c 5 0 6 -2 11 -2 s 6 2 11 2 H215 c 5 0 6 -2 11 -2 s 6 2 11 2";
export const GROUND_DOTS = [[3, 88], [237, 88]];
// A small heart drawn into the line, for the last stop.
export const HEART = "M228 80 c -2 -3 -7 -2 -6 2 c 1 3 6 6 6 6 c 0 0 5 -3 6 -6 c 1 -4 -4 -5 -6 -2";
