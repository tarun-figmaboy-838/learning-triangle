import { BRIDGE_LAYOUT, DECK_LAYOUT, PIER_LAYOUT } from '../data/layout.js';

/**
 * The bridge as scenery for the hook: concrete piers in the canal, the girder deck on them, and the three
 * glowing spots where a frame could go (drawn in CSS so they are crisp at any size).
 */
const SPOT_MARKUP = '<span class="hotspot__pulse"></span><span class="hotspot__pool"></span>'
  + '<span class="hotspot__column"><span class="hotspot__flow"></span></span>'
  + '<span class="hotspot__chevrons"><i></i><i></i></span>'
  + '<span class="hotspot__motes"><i></i><i></i><i></i><i></i><i></i><i></i></span>';

/** A concrete pier standing in the canal, with its rippling reflection. */
function buildPillar(x) {
  const { src: sideSrc, srcFront, artWidth, artHeight, width, topY, waterY } = PIER_LAYOUT;
  const height = (width * artHeight) / artWidth;
  // A square column: the middle pier is seen head-on; the outer ones show their side face toward the camera's
  // centre line (the art has it on the right; the right-hand pier is mirrored).
  const centre = Math.abs(x - 960) < 1;
  const src = centre ? srcFront : sideSrc;
  const unit = document.createElement('div');
  unit.className = `pillar-unit${!centre && x > 960 ? ' pillar-unit--mirror' : ''}`;
  Object.assign(unit.style, { left: `${x - width / 2}px`, top: `${topY}px`, width: `${width}px`, height: `${height.toFixed(1)}px` });
  unit.style.setProperty('--wet', `${waterY - topY}px`);
  unit.innerHTML = `
    <img class="pillar__reflection motion-ambient" src="${src}" alt="" draggable="false">
    <img class="pillar__body" src="${src}" alt="" draggable="false">`;
  return unit;
}

/**
 * The deck (sliced art): left end, repeated girder plates, right end. Its ends stand on bearings on the quay
 * blocks; over each pier a pair of bearing stiffeners sits on the girder's web.
 */
function buildDeck(bridgeEl) {
  const { x1, x2, scale: k, art, left, tile, right } = DECK_LAYOUT;
  const top = BRIDGE_LAYOUT.deckY - (art.stand - art.top) * k;            // the slab's top edge
  const leftW = left.width * k;
  const rightW = right.width * k;
  const middle = x2 - x1 - leftW - rightW;
  const tiles = Math.max(1, Math.round(middle / (tile.width * k)));
  const tileW = middle / tiles;
  const deck = document.createElement('div');
  deck.className = 'deck';
  deck.innerHTML = `
    <img class="deck__piece" src="${left.src}" alt="" draggable="false" style="left:${x1}px;top:${top.toFixed(1)}px;width:${leftW.toFixed(1)}px;height:${(left.height * k).toFixed(1)}px">
    <span class="deck__plates" style="left:${(x1 + leftW).toFixed(1)}px;top:${top.toFixed(1)}px;width:${middle.toFixed(1)}px;height:${(tile.height * k).toFixed(1)}px;background-image:url('${tile.src}');background-size:${tileW.toFixed(2)}px 100%"></span>
    <img class="deck__piece" src="${right.src}" alt="" draggable="false" style="left:${(x2 - rightW).toFixed(1)}px;top:${top.toFixed(1)}px;width:${rightW.toFixed(1)}px;height:${(right.height * k).toFixed(1)}px">`;
  // Its reflection in the canal, compressed like the piers' (same waterline), only over the water between the quays.
  const reflection = deck.cloneNode(true);
  reflection.className = 'deck deck--reflection';
  reflection.style.transformOrigin = `0 ${PIER_LAYOUT.waterY}px`;
  bridgeEl.append(reflection, deck);
  return deck;
}

export function createBridgeScenery({ bridgeEl }) {
  PIER_LAYOUT.xs.forEach((x) => bridgeEl.appendChild(buildPillar(x)));
  buildDeck(bridgeEl);
  const spots = BRIDGE_LAYOUT.spotXs.map((x) => {
    const spot = document.createElement('span');
    spot.className = 'hotspot hotspot--demo';
    spot.innerHTML = SPOT_MARKUP;
    spot.style.left = `${x}px`;
    spot.style.top = `${BRIDGE_LAYOUT.deckY}px`;
    bridgeEl.appendChild(spot);
    return spot;
  });
  return {
    showDemoSpots() {
      spots.forEach((spot) => spot.classList.add('is-visible'));
    },
    hideDemoSpots() {
      spots.forEach((spot) => spot.classList.remove('is-visible'));
    },
  };
}
