/**
 * Stage-space layout (1920 × 1080 master composition). styles/tokens.css mirrors the structural values.
 */
export const STAGE = Object.freeze({ width: 1920, height: 1080, centerX: 960, centerY: 540 });

const CRANE = 'assets/images/crane/';

/** The tower crane on the left quay: mast, base, a jib tiled across the canal, the trolley and the operator's cab. */
export const CRANE_RIG = Object.freeze({
  tower: Object.freeze({ mastSrc: `${CRANE}tower-mast-v2.webp`, baseSrc: `${CRANE}tower-base-v2.webp` }),
  jibTile: Object.freeze({ src: `${CRANE}jib-tile-v2.webp` }),
  jibTip: Object.freeze({ src: `${CRANE}jib-tip-v2.webp` }),
  trolley: Object.freeze({ src: `${CRANE}trolley-v2.webp`, width: 200, height: 98.4, top: -0.8 }),
  /** The cab (art 600 × 546, shown at 300 × 273) hangs under the jib; its frames and glass are drawn over the operator. */
  cabin: Object.freeze({ src: `${CRANE}cabin-seatless.webp`, frontSrc: `${CRANE}cabin-front-v2.webp`, left: -12.1, top: 94, width: 300, height: 273 }),
  /** Steel mount from the jib down to the cab's back plate. */
  cabinMount: Object.freeze({ left: 132, top: 92, width: 38, height: 42 }),
  /** The seated operator (2 × 2 atlas cells): back against the seat, feet and joystick box on the cab floor. */
  cabWindow: Object.freeze({ left: 23, top: 165.4, width: 170.7, height: 170.7 }),   // the operator sits on the seat (his joystick box on a floor post)
  /** A glow centred on the beacon painted on the cab roof; it pulses while the crane moves. */
  cabBeacon: Object.freeze({ left: -6.3, top: 63.5, size: 90 }),
  claw: Object.freeze({
    states: Object.freeze([
      Object.freeze({ id: 'open', src: `${CRANE}claw-open-v2.webp`, width: 169, height: 198 }),
      Object.freeze({ id: 'half', src: `${CRANE}claw-half-v2.webp`, width: 126, height: 198 }),
      Object.freeze({ id: 'closed', src: `${CRANE}claw-closed-v2.webp`, width: 92, height: 198 }),
    ]),
  }),
});

export const CRANE_LAYOUT = Object.freeze({
  pivotY: 93.7,        // where the cable leaves the trolley's sheave: the pendulum pivot
  minX: 330,
  maxX: 1690,
  homeX: 1660,         // where the trolley waits, and where it parks after a trip
  restY: 236,          // claw top when fully raised
  maxY: 760,           // claw top when fully lowered
  maxSpeed: 500,       // px per second along the jib
  hoistSpeed: 460,     // px per second up / down
  gripOffsetY: 176,    // distance from the claw top to the point held between the jaws
});

/** The hazard-stripe yard platform in front of the canal, and the frames lying on it. */
export const PLATFORM_LAYOUT = Object.freeze({
  src: 'assets/images/bridge/yard-platform-v2.webp',   // 1901 × 320 art (a floating work pontoon), 1160 px wide on stage
  deckLeft: 483,       // usable plate surface (inside the yellow end caps)
  deckRight: 1437,
  baseY: 950,          // where frames stand: centred on the grey plate
  pileXs: Object.freeze([561, 780, 951, 1149, 1355]),
  pileScale: 0.72,
});

/** The bridge deck the frames are carried to, and the three glowing spots on it. */
export const BRIDGE_LAYOUT = Object.freeze({
  deckY: 672,          // where frames stand on the deck's road plates
  spanLeft: 345,       // the truss ends on the outer piers (the game's bridge span)
  spanRight: 1575,
  spotXs: Object.freeze([690, 960, 1230]),
});

/**
 * The bridge deck (sliced art): a thick concrete slab (road on top, a pale 40 px front face) spanning the canal between the two stone
 * abutments' inner corners (x 224 / 1696 in the backdrop). The abutments' tops are level with its road surface and
 * carry the same road slab on to the stage edges, so the road runs straight off the bridge onto land.
 * Art rows: slab top 316, frame-standing line 370 (the slab's front edge), slab bottom 478. The navy truss stands on it,
 * so the steel reads against pale concrete (a navy girder under a navy truss merged into one flat band).
 */
export const DECK_LAYOUT = Object.freeze({
  x1: 224, x2: 1696,
  scale: 0.37,
  art: Object.freeze({ top: 316, stand: 370, beamBottom: 478 }),   // slab top, front edge (frames stand), slab bottom (712 on stage)
  /** The deck ends flush at the abutments' corners, where the same road slab carries on (painted on the backdrop):
   *  so its end sections are plain girder sections, with no end cap or bearing standing up on the corner. */
  left: Object.freeze({ src: 'assets/images/bridge/deck-tile-v2.webp', width: 224, height: 162 }),
  tile: Object.freeze({ src: 'assets/images/bridge/deck-tile-v2.webp', width: 224, height: 162 }),
  right: Object.freeze({ src: 'assets/images/bridge/deck-tile-v2.webp', width: 224, height: 162 }),
});

/** The three square concrete piers in the canal, carrying the slab: the outer two also carry the truss's ends.
 *  Each shows its side face toward the canal's centre line (the right one mirrored); the middle one is seen head-on. */
export const PIER_LAYOUT = Object.freeze({
  src: 'assets/images/bridge/pier-v2.webp', srcFront: 'assets/images/bridge/pier-front.webp', artWidth: 276, artHeight: 450,
  xs: Object.freeze([345, 960, 1575]), width: 92, topY: 712,      // pressed to the slab's underside (no bearing gap)
  waterY: 761,         // the waterline at the deck's depth: below it the concrete fades into the canal
});
