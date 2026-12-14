import { YARD_FRAMES } from '../data/yard-frames.js';
import { buildFrameSvg } from './frame-shapes.js';
import { PLATFORM_LAYOUT } from '../data/layout.js';
import { wait, playClassAnimation, prefersReducedMotion } from '../core/motion.js';

const DROP_MS = 950;        // a frame's fall onto the pontoon (option-drop-in), as in the game
const LAND_AT = 0.62;       // where in it the frame lands (the plonk and the puff)
const DROP_GAP = 520;       // one by one: the next frame starts falling as the one before lands
const SURFACE_MS = 1100;    // the pontoon rising out of the water (platform-surface)

/** The yard platform in front of the canal and the steel frames lying on it (the hook lifts one of them).
 * `onSurface()`: the pontoon starts to rise (sound, splashes). `onLand(x, y)`: a frame lands on it (plonk, puff). */
export function createYardController({ platformEl, placedLayerEl, onSurface, onLand }) {
  const deck = new Image();
  deck.className = 'platform__deck';
  deck.src = PLATFORM_LAYOUT.src;
  deck.alt = '';
  deck.draggable = false;
  const framesLayer = document.createElement('div');
  framesLayer.className = 'platform__options';
  platformEl.append(deck, framesLayer);
  const pile = [];

  /** A frame element plus its geometry: size, corner positions, and the top corner the claw grabs. */
  function buildFrame(frame, index) {
    const { svg, ...geometry } = buildFrameSvg(frame, { scale: PLATFORM_LAYOUT.pileScale });
    const element = document.createElement('div');
    element.className = 'triangle triangle--pile';
    element.style.width = `${geometry.width}px`;
    element.style.height = `${geometry.height}px`;
    element.appendChild(svg);
    const item = { id: `pile-${index}`, element, ...geometry, homeCenterX: PLATFORM_LAYOUT.pileXs[index], baseY: PLATFORM_LAYOUT.baseY };
    element.style.left = `${item.homeCenterX - item.width / 2}px`;
    element.style.top = `${item.baseY - item.baseOffset}px`;
    return item;
  }

  function enter(element, delayMs, item = null) {
    if (prefersReducedMotion()) return;
    element.style.animationDelay = `${delayMs}ms`;
    if (item && onLand) setTimeout(() => onLand(item.homeCenterX, item.baseY), delayMs + DROP_MS * LAND_AT);
    element.classList.add('is-entering');
    // Only the frame's own fall ends it: its joints' bolt animations end first and their animationend bubbles up here.
    const onEnd = (event) => {
      if (event.target !== element) return;
      element.removeEventListener('animationend', onEnd);
      element.classList.remove('is-entering');
      element.style.animationDelay = '';
    };
    element.addEventListener('animationend', onEnd);
  }

  /** The pontoon rises out of the water where it floats (from under it at once, never sliding back up first). */
  function surface() {
    platformEl.classList.add('is-snapping');
    platformEl.classList.remove('is-away');
    void platformEl.offsetWidth;
    platformEl.classList.remove('is-snapping');
    if (prefersReducedMotion()) return Promise.resolve();
    playClassAnimation(platformEl, 'is-surfacing', SURFACE_MS);
    onSurface?.();
    return wait(700);
  }

  async function leave(elements) {
    if (!elements.length) return;
    if (!prefersReducedMotion()) {
      elements.forEach((element, index) => {
        element.style.animationDelay = `${index * 60}ms`;
        element.classList.add('is-leaving');
      });
      await wait(400 + elements.length * 60);
    }
    elements.forEach((element) => element.remove());
  }

  return {
    /** The pontoon surfaces (resolves when it is up, before its last bob). */
    enterPlatform: () => surface(),
    /** Under the water at once (the scene then opens on it surfacing). */
    hidePlatform() {
      platformEl.classList.add('is-snapping', 'is-away');
      void platformEl.offsetWidth;
      platformEl.classList.remove('is-snapping');
    },
    /** The frames fall onto the pontoon one by one. Resolves when the last has landed. */
    showIntroPile() {
      if (pile.length) return Promise.resolve();
      YARD_FRAMES.forEach((frame, index) => {
        const item = buildFrame(frame, index);
        framesLayer.appendChild(item.element);
        pile.push(item);
        enter(item.element, index * DROP_GAP, item);
      });
      return prefersReducedMotion() ? Promise.resolve() : wait((YARD_FRAMES.length - 1) * DROP_GAP + DROP_MS * LAND_AT);
    },
    pileItems() {
      return [...pile];
    },
    async clearIntroPile() {
      const elements = pile.map((item) => item.element);
      pile.length = 0;
      await leave(elements);
    },
    /** One frame after another gives a small focus bob (never all at once). */
    async focusPulseSequence(signal) {
      for (const item of pile) {
        playClassAnimation(item.element, 'is-focus-pulse', 800);
        await wait(prefersReducedMotion() ? 0 : 170, signal);
      }
    },
    /** The frame now stands in the world at the scale its depth gave it (0.6 on the bridge). */
    placeInWorld(item, left, top, scale = 1) {
      item.element.style.left = `${left}px`;
      item.element.style.top = `${top}px`;
      item.element.style.width = `${item.width * scale}px`;
      item.element.style.height = `${item.height * scale}px`;
      item.element.classList.toggle('is-scaled', scale !== 1);
      placedLayerEl.appendChild(item.element);
    },
    seat: (item) => playClassAnimation(item.element, 'is-seated', 600),
    rejectShake: (item) => playClassAnimation(item.element, 'is-rejected', 720),
    async dropIntoWater(item) {
      await playClassAnimation(item.element, 'is-falling', 980);
      item.element.remove();
    },
  };
}
