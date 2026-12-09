/**
 * The crew of the title and the huddle: the builder and three helpers (the two on the bridge deck are
 * js/gameplay/site-crew.js), each a set of 2 × 2 sprite atlases (assets/images/crew/<who>/,
 * made with Figma AI and aligned by tools/sprites.py) and the poses played from them (js/core/sprite-actor.js).
 * Frame numbers: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right.
 */
const C = 'assets/images/crew/';
const sheet = (who, ...names) => Object.fromEntries(names.map((n) => [n, `${C}${who}/${n}.webp`]));

export const CREW = Object.freeze({
  /** The builder (flannel shirt, hi-vis vest, blueprint): title host and the huddle's lead. Faces right. */
  builder: {
    sheets: sheet('builder', 'idle', 'wave', 'huddle'),
    poses: {
      idle: { sheet: 'idle', frames: [0, 1, 2, 1, 0, 3], durations: [2800, 70, 90, 70, 1600, 1800] },
      wave: { sheet: 'wave', frames: [0, 1, 2, 1, 2, 3], ms: 170, once: true, next: 'idle' },
      talk: { sheet: 'huddle', frames: [0, 1, 0, 1, 2, 1], durations: [700, 600, 520, 700, 900, 620] },
      point: { sheet: 'huddle', frames: [0], ms: 1200 },
    },
  },
  /** Carries a steel beam (white hat with headlamp). Walks to the right. */
  beam: {
    sheets: sheet('beam', 'walk', 'huddle'),
    poses: {
      walk: { sheet: 'walk', frames: [0, 1, 2, 3], ms: 150 },
      huddle: { sheet: 'huddle', frames: [0, 2, 0, 1], durations: [1500, 1200, 900, 1100] },
      thumbs: { sheet: 'huddle', frames: [3], ms: 1200 },
    },
  },
  /** Tightens bolts with a big wrench (blue hat). Faces left. */
  wrench: {
    sheets: sheet('wrench', 'work', 'huddle'),
    poses: {
      work: { sheet: 'work', frames: [0, 1, 2, 1, 3], durations: [260, 260, 260, 260, 900] },
      huddle: { sheet: 'huddle', frames: [0, 2, 0, 1], durations: [1400, 1000, 1200, 1300] },
      thumbs: { sheet: 'huddle', frames: [3], ms: 1200 },
    },
  },
  /** The site supervisor with the radio and clipboard (red hat). Faces right. */
  radio: {
    sheets: sheet('radio', 'work', 'huddle'),
    poses: {
      work: { sheet: 'work', frames: [0, 1, 0, 1, 3, 2], durations: [500, 400, 500, 400, 1600, 1400] },
      huddle: { sheet: 'huddle', frames: [0, 1, 0, 2], durations: [900, 800, 1100, 1400] },
      point: { sheet: 'huddle', frames: [0], ms: 1500, once: true, next: 'huddle' },
    },
  },
});

/** The sheets the huddle cutscene needs (preloaded with it). */
export const HUDDLE_SOURCES = [CREW.builder.sheets.huddle, CREW.beam.sheets.huddle, CREW.wrench.sheets.huddle, CREW.radio.sheets.huddle];
