/**
 * The blueprint's widgets: buttons, name tags, the praise chip, answer options (a row or a column whose chosen
 * answer becomes a tag), the multi-select grid, the sorting board, the labelling board, the bridge drawing and
 * the ghost hand. Each returns plain DOM plus a small API; the flow (learning-flow.js) decides when they appear.
 * All are CSS and SVG (no images). Before an answer every option looks the same: no colour, size or motion
 * gives the answer away.
 */
import { buildTriangleFigure } from './triangle-figure.js';
import { svgEl } from './triangle-draw.js';
import { playClassAnimation, prefersReducedMotion } from '../core/motion.js';

/** The lesson's widgets use no images (kept as an export for the boot's preload list). */
export const WIDGET_IMAGES = [];

const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduced = () => prefersReducedMotion();

function element(tag, className, html = '') {
  const node = document.createElement(tag);
  node.className = className;
  if (html) node.innerHTML = html;
  return node;
}

function place(node, { left, top, right, bottom, width, height } = {}) {
  if (left !== undefined) node.style.left = `${left}px`;
  if (top !== undefined) node.style.top = `${top}px`;
  if (right !== undefined) node.style.right = `${right}px`;
  if (bottom !== undefined) node.style.bottom = `${bottom}px`;
  if (width !== undefined) node.style.width = `${width}px`;
  if (height !== undefined) node.style.height = `${height}px`;
  return node;
}

const enter = (node, name = 'is-entering', ms = 520) => playClassAnimation(node, name, ms);
async function leave(node, ms = 320) {
  if (!node.isConnected) return;
  if (!reduced()) await playClassAnimation(node, 'is-leaving', ms);
  node.remove();
}
/** An element's box in `host` px (the card is scaled on the stage, so client px are divided back). */
function boxIn(host, el) {
  const h = host.getBoundingClientRect();
  const k = h.width / (host.offsetWidth || 1) || 1;
  const r = el.getBoundingClientRect();
  return { left: (r.left - h.left) / k, top: (r.top - h.top) / k, width: r.width / k, height: r.height / k, cx: (r.left + r.width / 2 - h.left) / k, cy: (r.top + r.height / 2 - h.top) / k };
}
/** Moves `el` from where it was (`before`, a client rect) to where it is now, smoothly (FLIP). */
function flipFrom(el, before, ms = 620) {
  if (reduced() || !el.animate) return Promise.resolve();
  const after = el.getBoundingClientRect();
  const host = el.offsetParent ?? el.parentElement;
  const k = host ? host.getBoundingClientRect().width / (host.offsetWidth || 1) || 1 : 1;
  const dx = (before.left - after.left) / k;
  const dy = (before.top - after.top) / k;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return Promise.resolve();
  const anim = el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: ms, easing: 'cubic-bezier(0.22, 0.9, 0.3, 1)' });
  return anim.finished.catch(() => {});
}

/* ---------- Buttons ---------- */

/** A drafting-room button: CHECK (navy), CONTINUE and the final call to action (amber). */
export function createPillButton({ overlayEl, text, tone = 'check', at = {}, onPress, enabled = true }) {
  const button = element('button', `ws-btn ws-btn--${tone} ws-interactive`, `<span class="ws-btn__text">${escapeHtml(text)}</span>`);
  button.type = 'button';
  button.disabled = !enabled;
  place(button, at);
  if (at.center) button.classList.add('ws-btn--center');
  button.addEventListener('click', () => {
    if (button.disabled) return;
    onPress?.();
  });
  overlayEl.appendChild(button);
  enter(button, 'is-entering', 420);
  return {
    element: button,
    setEnabled(value) { button.disabled = !value; },
    pressOnce() { button.disabled = true; button.classList.add('is-pressed'); },
    remove: () => leave(button, 240),
  };
}

/* ---------- Tags and chips ---------- */

/** A shape's name, stamped under it: "Scalene Triangle". */
export function createBadge({ overlayEl, text, tone, at }) {
  const badge = element('div', `ws-badge ws-badge--${tone}`, escapeHtml(text));
  const { center = false, ...where } = at ?? {};
  place(badge, where);
  if (center) badge.classList.add('ws-badge--centred');
  overlayEl.appendChild(badge);
  enter(badge, 'is-entering', 560);
  return { element: badge, remove: () => leave(badge), pulse: () => playClassAnimation(badge, 'is-pulse', 700) };
}

/** "Great job!" / "Amazing work!": the praise for an answer the learner found on their own. */
export function createPraise({ overlayEl, text, at }) {
  const chip = element('div', 'ws-praise', `<span class="ws-praise__tick" aria-hidden="true"></span>${escapeHtml(text)}`);
  const { center = false, ...where } = at ?? {};
  place(chip, where);
  if (center) chip.classList.add('ws-praise--centred');
  overlayEl.appendChild(chip);
  enter(chip, 'is-entering', 560);
  return { element: chip, remove: () => leave(chip) };
}

/* ---------- Answers: a row under the shape, or a column beside it ---------- */

/**
 * The options of one question. `layout` 'row' centres them on `at.left` (or the card), 'column' stacks them.
 * A wrong pick turns retry-red, shakes and stays out; the right one turns green and, with `keepAsTag`, becomes
 * the shape's tag while the others leave.
 */
export function createOptions({ overlayEl, prompt, options, audio, onSelect, at = {}, layout = 'row', hostEl = overlayEl }) {
  const root = element('div', `ws-options ws-options--${layout}`);
  root.setAttribute('role', 'radiogroup');
  root.setAttribute('aria-label', prompt);
  place(root, at);
  if (layout === 'row' && at.left === undefined) root.classList.add('ws-options--centred');
  let enabled = true;
  const buttons = options.map((option, index) => {
    const button = element('button', 'ws-option ws-interactive', `<span class="ws-option__text">${escapeHtml(option)}</span>`);
    button.type = 'button';
    button.dataset.option = option;
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', 'false');
    button.style.setProperty('--i', String(index));
    button.addEventListener('click', () => {
      if (!enabled || button.disabled) return;
      audio?.play('uiTap');
      for (const other of buttons) {
        other.classList.toggle('is-selected', other === button);
        other.setAttribute('aria-checked', String(other === button));
      }
      onSelect?.(option, button);
    });
    root.appendChild(button);
    return button;
  });
  hostEl.appendChild(root);
  enter(root, 'is-entering', 560);
  const find = (option) => buttons.find((b) => b.dataset.option === option);
  return {
    element: root,
    buttons,
    setEnabled(value) {
      enabled = Boolean(value);
      root.classList.toggle('is-locked', !enabled);
    },
    async markIncorrect(option) {
      const button = find(option);
      if (!button) return;
      button.classList.remove('is-selected');
      button.classList.add('is-incorrect');
      button.setAttribute('aria-checked', 'false');
      await playClassAnimation(button, 'is-shaking', 520);
      button.disabled = true;                             // a ruled-out answer cannot be picked again
    },
    markCorrect(option) {
      const button = find(option);
      for (const b of buttons) b.classList.remove('is-selected');
      button?.classList.add('is-correct');
      buttons.forEach((b) => { b.disabled = true; });
      return button;
    },
    /** The right answer stays as a tag; the other options leave and it slides to where they were. */
    async keepAsTag(option, { tone } = {}) {
      const button = find(option);
      if (!button) return null;
      const others = buttons.filter((b) => b !== button);
      await Promise.all(others.map((b) => leave(b, 300)));
      const before = button.getBoundingClientRect();
      const tag = element('div', `ws-tag ws-tag--${tone ?? 'plain'}`, escapeHtml(option));
      tag.dataset.option = option;
      button.replaceWith(tag);
      root.classList.add('is-settled');
      await flipFrom(tag, before, 420);
      return tag;
    },
    remove: () => leave(root),
  };
}

/** The tag stack beside (or under) the shape: answers kept as tags, in the order they were found. */
export function createTagDock({ overlayEl, at = {} }) {
  const dock = element('div', 'ws-dock');
  place(dock, at);
  overlayEl.appendChild(dock);
  return {
    element: dock,
    get tags() { return [...dock.querySelectorAll('.ws-tag')]; },
    /** Takes a tag in (from wherever it is now, smoothly). */
    async adopt(tag) {
      const before = tag.getBoundingClientRect();
      dock.appendChild(tag);
      await flipFrom(tag, before, 520);
      return tag;
    },
    /** A tag made directly (a debug jump into the middle of the sequence). */
    add(text, tone) {
      const tag = element('div', `ws-tag ws-tag--${tone ?? 'plain'}`, escapeHtml(text));
      tag.dataset.option = text;
      dock.appendChild(tag);
      enter(tag, 'is-entering', 420);
      return tag;
    },
    /** The whole stack moves to `at` (left/top in overlay px) as a row or a column, smoothly. */
    async moveTo(next, { row = false, ms = 760 } = {}) {
      const tags = [...dock.children];
      const before = tags.map((t) => t.getBoundingClientRect());
      place(dock, next);
      dock.classList.toggle('ws-dock--row', row);
      await Promise.all(tags.map((t, i) => flipFrom(t, before[i], ms)));
    },
    pulse(i) { const tag = dock.children[i]; return tag ? playClassAnimation(tag, 'is-pulse', 700) : Promise.resolve(); },
    remove: () => leave(dock),
  };
}

/* ---------- Multi-select: four cards, pick every one that fits ---------- */

export function createMultiGrid({ overlayEl, cards, audio, onChange }) {
  const root = element('div', 'ws-grid');
  const selection = new Set();
  let enabled = true;
  const buttons = cards.map((card, index) => {
    const button = element('button', 'ws-pick ws-interactive');
    button.type = 'button';
    button.dataset.card = card.id;
    button.setAttribute('aria-pressed', 'false');
    button.style.setProperty('--i', String(index));
    button.setAttribute('aria-label', `Triangle ${card.id}`);
    // Angle values inside the corners, thin lines, room round the figure.
    const figure = buildTriangleFigure(card.spec, { width: 300, height: 250, pad: 22, labels: 'angles', arcs: true, square: true, stroke: 4, labelSize: 22, radius: 30 });
    button.append(figure.svg, element('span', 'ws-pick__tick', ''));
    place(button, { left: 40 + index * 375, top: 60 });
    button.addEventListener('click', () => {
      if (!enabled || button.disabled) return;
      audio?.play('uiTap');
      const on = !selection.has(card.id);
      if (on) selection.add(card.id); else selection.delete(card.id);
      button.classList.toggle('is-selected', on);
      button.setAttribute('aria-pressed', String(on));
      onChange?.(new Set(selection));
    });
    root.appendChild(button);
    return button;
  });
  overlayEl.appendChild(root);
  enter(root, 'is-entering', 560);
  return {
    element: root,
    buttons,
    get selection() { return new Set(selection); },
    setEnabled(value) { enabled = Boolean(value); root.classList.toggle('is-locked', !enabled); },
    /** After a wrong CHECK: wrong picks shake red and clear (they can be picked again); right picks stay. */
    async shakeWrong(correctIds) {
      const wrong = buttons.filter((b) => selection.has(b.dataset.card) && !correctIds.includes(b.dataset.card));
      wrong.forEach((b) => b.classList.add('is-incorrect'));
      await Promise.all(wrong.map((b) => playClassAnimation(b, 'is-shaking', 520)));
      await new Promise((r) => setTimeout(r, reduced() ? 0 : 380));
      for (const b of wrong) {
        selection.delete(b.dataset.card);
        b.classList.remove('is-selected', 'is-incorrect');
        b.setAttribute('aria-pressed', 'false');
      }
      return wrong.map((b) => b.dataset.card);
    },
    /** Help after three tries: the right cards are picked for the learner. */
    selectOnly(ids) {
      for (const b of buttons) {
        const on = ids.includes(b.dataset.card);
        if (on) selection.add(b.dataset.card); else selection.delete(b.dataset.card);
        b.classList.toggle('is-selected', on);
        b.setAttribute('aria-pressed', String(on));
      }
    },
    markResult(correctIds) {
      for (const b of buttons) {
        const right = correctIds.includes(b.dataset.card);
        b.classList.toggle('is-correct', right);
        b.classList.toggle('is-dimmed', !right);
        b.classList.remove('is-selected');
      }
    },
    remove: () => leave(root),
  };
}

/* ---------- Sorting: every triangle on view at once, three trays below ---------- */

/** Where the bench cards and the trays sit (overlay px); pure, so the tests can check what stands over what. */
export function sortLayout(cardCount, binCount, width = 1560) {
  const CARD = 260;
  const GAP = 52;
  const TRAY = 360;
  const TRAY_GAP = 70;
  const rowLeft = Math.round((width - (cardCount * CARD + (cardCount - 1) * GAP)) / 2);
  const traysLeft = Math.round((width - (binCount * TRAY + (binCount - 1) * TRAY_GAP)) / 2);
  return {
    card: CARD,
    tray: TRAY,
    cards: Array.from({ length: cardCount }, (_, i) => ({ left: rowLeft + i * (CARD + GAP), top: 34 })),
    trays: Array.from({ length: binCount }, (_, i) => ({ left: traysLeft + i * (TRAY + TRAY_GAP), top: 404 })),
  };
}

/** A drag (or a tap, then a tap on a tray) carries a card; `toHost` maps client px into the overlay. */
function makeDraggable(node, { hostEl, onStart, onMove, onEnd, enabled }) {
  let drag = null;
  node.addEventListener('pointerdown', (event) => {
    if (!enabled() || drag) return;
    event.preventDefault();
    try { node.setPointerCapture(event.pointerId); } catch { /* older browsers */ }
    const k = hostEl.getBoundingClientRect().width / (hostEl.offsetWidth || 1) || 1;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, k, moved: false };
    onStart?.();
  });
  node.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = (event.clientX - drag.x) / drag.k;
    const dy = (event.clientY - drag.y) / drag.k;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    onMove?.(dx, dy, event);
  });
  const end = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved } = drag;
    drag = null;
    onEnd?.(moved, event);
  };
  node.addEventListener('pointerup', end);
  node.addEventListener('pointercancel', end);
}

/**
 * Four cards on the bench, in a fixed order that never lines up with the trays (the card above a tray is never
 * its answer); a card is dragged (or tapped, then its tray tapped) into a tray. A right drop sinks in with a
 * stamp; a wrong one is shown red and goes back to its own place.
 */
export function createSortBoard({ overlayEl, cards, bins, audio, onDrop, onAllSorted }) {
  const root = element('div', 'ws-sort');
  let enabled = true;
  let selected = null;
  const sorted = new Set();
  const layout = sortLayout(cards.length, bins.length);
  const CARD = layout.card;

  const trays = bins.map((bin, index) => {
    const tray = element('button', 'ws-tray ws-interactive', `<span class="ws-tray__slots"></span><span class="ws-tray__label">${escapeHtml(bin.label)}</span>`);
    tray.type = 'button';
    tray.dataset.bin = bin.id;
    tray.style.setProperty('--i', String(index));
    tray.setAttribute('aria-label', `${bin.label} tray`);
    place(tray, { ...layout.trays[index], width: layout.tray });
    tray.addEventListener('click', () => { if (enabled && selected) drop(selected, bin.id); });
    root.appendChild(tray);
    return tray;
  });
  const trayOf = (id) => trays.find((t) => t.dataset.bin === id);

  const cardEls = cards.map((card, index) => {
    const node = element('button', 'ws-sort-card ws-interactive');
    node.type = 'button';
    node.dataset.card = card.id;
    node.style.setProperty('--i', String(index));
    node.setAttribute('aria-label', `Triangle ${card.id}`);
    const figure = buildTriangleFigure(card.spec, { width: CARD - 16, height: CARD - 30, pad: 30, labels: 'sides', ticks: true, stroke: 4, labelSize: 22 });
    node.append(figure.svg);
    place(node, { ...layout.cards[index], width: CARD, height: CARD });
    makeDraggable(node, {
      hostEl: overlayEl,
      enabled: () => enabled && !sorted.has(card.id),
      onStart: () => { node.classList.add('is-dragging'); audio?.play('vertexPick'); },
      onMove: (dx, dy) => {
        node.style.translate = `${dx}px ${dy}px`;
        const over = trayUnder(node);
        trays.forEach((t) => t.classList.toggle('is-over', t === over));
      },
      onEnd: (moved) => {
        node.classList.remove('is-dragging');
        const over = moved ? trayUnder(node) : null;
        trays.forEach((t) => t.classList.remove('is-over'));
        if (over) { drop(card.id, over.dataset.bin); return; }
        node.style.translate = '';
        if (!moved) select(card.id);
      },
    });
    root.appendChild(node);
    return node;
  });
  const cardEl = (id) => cardEls.find((c) => c.dataset.card === id);

  function trayUnder(node) {
    const r = node.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return trays.find((t) => { const b = t.getBoundingClientRect(); return cx > b.left - 20 && cx < b.right + 20 && cy > b.top - 60 && cy < b.bottom + 20; }) ?? null;
  }
  function select(id) {
    if (!enabled || sorted.has(id)) return;
    audio?.play('uiTap');
    selected = selected === id ? null : id;
    cardEls.forEach((c) => c.classList.toggle('is-selected', c.dataset.card === selected));
    root.classList.toggle('is-choosing', Boolean(selected));
  }
  /** Settles card `id` into tray `binId` (its slot in the tray's row of small cards). */
  function settle(id, binId) {
    const node = cardEl(id);
    const tray = trayOf(binId);
    sorted.add(id);
    node.classList.remove('is-selected', 'is-dragging');
    const inTray = [...sorted].filter((c) => cards.find((x) => x.id === c)?.answer === binId).length - 1;
    const t = boxIn(overlayEl, tray);
    node.style.translate = '';
    node.classList.add('is-sorted');
    place(node, { left: Math.round(t.left + 26 + inTray * 116), top: Math.round(t.top + 16), width: 104, height: 104 });
    node.disabled = true;
    tray.classList.add('is-receiving');
    setTimeout(() => tray.classList.remove('is-receiving'), 520);
  }
  function drop(id, binId) {
    selected = null;
    cardEls.forEach((c) => c.classList.remove('is-selected'));
    root.classList.remove('is-choosing');
    const ok = onDrop?.(id, binId);
    const node = cardEl(id);
    if (ok) {
      audio?.play('stamp');
      settle(id, binId);
      if (sorted.size === cards.length) onAllSorted?.();
      return true;
    }
    // Wrong: the tray shows red for a moment and the card goes home.
    audio?.play('softNo');
    const tray = trayOf(binId);
    tray.classList.add('is-wrong');
    node.classList.add('is-wrong');
    setTimeout(() => { tray.classList.remove('is-wrong'); node.classList.remove('is-wrong'); }, reduced() ? 0 : 700);
    node.classList.add('is-returning');
    node.style.translate = '';
    setTimeout(() => node.classList.remove('is-returning'), 460);
    return false;
  }

  overlayEl.appendChild(root);
  enter(root, 'is-entering', 560);
  return {
    element: root,
    get sorted() { return new Set(sorted); },
    setEnabled(value) { enabled = Boolean(value); root.classList.toggle('is-locked', !enabled); },
    /** Help: card `id` is carried into its tray for the learner. */
    async assist(id, binId, { hand } = {}) {
      const node = cardEl(id);
      const from = boxIn(overlayEl, node);
      const to = boxIn(overlayEl, trayOf(binId));
      if (hand) await hand.drag([from.cx, from.cy], [to.cx, to.cy - 20]);
      audio?.play('stamp');
      settle(id, binId);
      if (sorted.size === cards.length) onAllSorted?.();
    },
    /** For the ghost hand: from the first unsorted card to its own tray (overlay px), and its figure. */
    ghostPath() {
      const card = cards.find((c) => !sorted.has(c.id));
      if (!card) return null;
      const a = boxIn(overlayEl, cardEl(card.id));
      const b = boxIn(overlayEl, trayOf(bins.find((x) => x.id !== card.answer).id));   // shows the gesture, never the answer
      return { figure: cardEl(card.id).querySelector('svg'), from: [a.cx, a.cy], to: [b.cx, b.cy - 20] };
    },
    /** The QA play-through's targets, in client px. */
    targets() {
      const centre = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      return {
        cards: cards.filter((c) => !sorted.has(c.id)).map((c) => ({ id: c.id, answer: c.answer, ...centre(cardEl(c.id)) })),
        bins: Object.fromEntries(trays.map((t) => [t.dataset.bin, centre(t)])),
      };
    },
    remove: () => leave(root),
  };
}

/* ---------- Labelling: two triangles, four tags, two tags each ---------- */

export function createLabelBoard({ overlayEl, shapes, tags, audio, onPlace, onComplete }) {
  const root = element('div', 'ws-label');
  let enabled = true;
  let selected = null;
  const placed = new Map();          // tag id -> shape id
  const W = 600;
  const H = 330;
  const lefts = [110, 850];
  const boards = shapes.map((shape, index) => {
    const card = element('button', 'ws-label-card ws-interactive');
    card.type = 'button';
    card.dataset.shape = shape.id;
    card.setAttribute('aria-label', `Triangle ${shape.id}`);
    const figure = buildTriangleFigure(shape.spec, { width: W - 40, height: 250, pad: 34, labels: 'both', ticks: true, arcs: true, square: true, stroke: 4, labelSize: 22, radius: 32 });
    const slots = element('div', 'ws-label-card__slots', '<span class="ws-slot" data-by="sides"></span><span class="ws-slot" data-by="angles"></span>');
    card.append(figure.svg, slots);
    place(card, { left: lefts[index], top: 10, width: W, height: H });
    card.addEventListener('click', () => { if (enabled && selected) drop(selected, shape.id); });
    root.appendChild(card);
    return card;
  });
  const boardOf = (id) => boards.find((b) => b.dataset.shape === id);
  const tray = element('div', 'ws-label-tray');
  root.appendChild(tray);
  // The tags are mixed so neither the order nor the position gives a pairing away.
  const order = [tags[2], tags[0], tags[3], tags[1]].filter(Boolean);
  const tagEls = order.map((tag, index) => {
    const node = element('button', 'ws-tag ws-tag--loose ws-interactive', escapeHtml(tag.text));
    node.type = 'button';
    node.dataset.tag = tag.id;
    node.style.setProperty('--i', String(index));
    makeDraggable(node, {
      hostEl: overlayEl,
      enabled: () => enabled && !placed.has(tag.id),
      onStart: () => { node.classList.add('is-dragging'); audio?.play('vertexPick'); },
      onMove: (dx, dy) => {
        node.style.translate = `${dx}px ${dy}px`;
        const over = boardUnder(node);
        boards.forEach((b) => b.classList.toggle('is-over', b === over));
      },
      onEnd: (moved) => {
        node.classList.remove('is-dragging');
        const over = moved ? boardUnder(node) : null;
        boards.forEach((b) => b.classList.remove('is-over'));
        if (over) { drop(tag.id, over.dataset.shape); return; }
        node.style.translate = '';
        if (!moved) select(tag.id);
      },
    });
    tray.appendChild(node);
    return node;
  });
  const tagEl = (id) => tagEls.find((t) => t.dataset.tag === id);
  function boardUnder(node) {
    const r = node.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    return boards.find((b) => { const q = b.getBoundingClientRect(); return cx > q.left && cx < q.right && cy > q.top && cy < q.bottom + 30; }) ?? null;
  }
  function select(id) {
    if (!enabled || placed.has(id)) return;
    audio?.play('uiTap');
    selected = selected === id ? null : id;
    tagEls.forEach((t) => t.classList.toggle('is-selected', t.dataset.tag === selected));
    root.classList.toggle('is-choosing', Boolean(selected));
  }
  async function settle(tagId, shapeId) {
    const node = tagEl(tagId);
    const tag = tags.find((t) => t.id === tagId);
    const slot = boardOf(shapeId).querySelector(`.ws-slot[data-by="${tag.by}"]`);
    placed.set(tagId, shapeId);
    const before = node.getBoundingClientRect();
    node.style.translate = '';
    node.classList.remove('is-selected', 'is-dragging', 'ws-tag--loose');
    node.classList.add('is-placed', `ws-tag--${tagId}`);
    node.disabled = true;
    slot.appendChild(node);
    slot.classList.add('is-filled');
    await flipFrom(node, before, 380);
  }
  function drop(tagId, shapeId) {
    selected = null;
    tagEls.forEach((t) => t.classList.remove('is-selected'));
    root.classList.remove('is-choosing');
    const shape = shapes.find((s) => s.id === shapeId);
    const ok = shape.answers.includes(tagId);
    onPlace?.(tagId, shapeId, ok);
    const node = tagEl(tagId);
    if (ok) {
      audio?.play('stamp');
      settle(tagId, shapeId);
      if (placed.size === tags.length) onComplete?.();
      return;
    }
    audio?.play('softNo');
    const card = boardOf(shapeId);
    card.classList.add('is-wrong');
    node.classList.add('is-wrong');
    setTimeout(() => { card.classList.remove('is-wrong'); node.classList.remove('is-wrong'); }, reduced() ? 0 : 700);
    node.classList.add('is-returning');
    node.style.translate = '';
    setTimeout(() => node.classList.remove('is-returning'), 460);
  }
  overlayEl.appendChild(root);
  enter(root, 'is-entering', 560);
  return {
    element: root,
    setEnabled(value) { enabled = Boolean(value); root.classList.toggle('is-locked', !enabled); },
    /** Help: every tag still loose is carried to its triangle. */
    async assistAll({ hand } = {}) {
      for (const tag of tags) {
        if (placed.has(tag.id)) continue;
        const shape = shapes.find((s) => s.answers.includes(tag.id));
        const from = boxIn(overlayEl, tagEl(tag.id));
        const to = boxIn(overlayEl, boardOf(shape.id));
        if (hand) await hand.drag([from.cx, from.cy], [to.cx, to.top + to.height - 40]);
        audio?.play('stamp');
        await settle(tag.id, shape.id);
      }
      if (placed.size === tags.length) onComplete?.();
    },
    ghostPath() {
      const tag = tags.find((t) => !placed.has(t.id));
      if (!tag) return null;
      const a = boxIn(overlayEl, tagEl(tag.id));
      const b = boxIn(overlayEl, boards[0]);
      return { from: [a.cx, a.cy], to: [b.cx, b.cy] };
    },
    targets() {
      const centre = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      return {
        tags: tags.filter((t) => !placed.has(t.id)).map((t) => ({ id: t.id, ...centre(tagEl(t.id)) })),
        shapes: shapes.map((s) => ({ id: s.id, answers: s.answers, ...centre(boardOf(s.id)) })),
      };
    },
    remove: () => leave(root),
  };
}

/* ---------- The handoff: a truss bridge drawn on the blueprint, made of the lesson's triangles ---------- */

/**
 * A Warren truss over two piers: equilateral panels along the span, a right-angled panel at each end. It is
 * drawn member by member; `lightPanels(kind)` lights the triangles of one kind. Overlay px.
 */
export function createBridgeDrawing({ overlayEl }) {
  const svg = svgEl('svg', { class: 'ws-bridge', viewBox: '0 0 1560 640', 'aria-hidden': 'true' });
  const deckY = 420;
  const topY = deckY - 190;
  const panel = 190 * (2 / Math.sqrt(3));             // equilateral: height 190 → side ≈ 219
  const n = 5;                                         // equilateral panels pointing up
  const spanW = panel * n;
  const left = (1560 - spanW) / 2;
  const right = left + spanW;
  const bottom = Array.from({ length: n + 1 }, (_, i) => [left + i * panel, deckY]);
  const top = Array.from({ length: n }, (_, i) => [left + (i + 0.5) * panel, topY]);
  const P = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const panels = [];
  // End panels: right-angled (the 90° at the deck under the first / last top node).
  panels.push({ kind: 'right', pts: [[left - panel / 2, deckY], [left + panel / 2, topY], [left + panel / 2, deckY]] });
  panels.push({ kind: 'right', pts: [[right + panel / 2, deckY], [right - panel / 2, topY], [right - panel / 2, deckY]] });
  for (let i = 0; i < n; i += 1) panels.push({ kind: 'equilateral', pts: [bottom[i], top[i], bottom[i + 1]] });
  for (let i = 0; i < n - 1; i += 1) panels.push({ kind: 'equilateral', pts: [top[i], bottom[i + 1], top[i + 1]] });
  const ground = svgEl('g', { class: 'ws-bridge__ground' });
  const bankL = `M 40 ${deckY + 6} L ${left - panel / 2 + 10} ${deckY + 6} L ${left - panel / 2 + 60} ${deckY + 170} L 40 ${deckY + 170} Z`;
  const bankR = `M 1520 ${deckY + 6} L ${right + panel / 2 - 10} ${deckY + 6} L ${right + panel / 2 - 60} ${deckY + 170} L 1520 ${deckY + 170} Z`;
  ground.append(svgEl('path', { class: 'ws-bridge__bank', d: bankL }), svgEl('path', { class: 'ws-bridge__bank', d: bankR }));
  for (const x of [left + panel * 1.5, right - panel * 1.5]) ground.append(svgEl('rect', { class: 'ws-bridge__pier', x: (x - 22).toFixed(1), y: deckY + 14, width: 44, height: 150 }));
  ground.append(svgEl('path', { class: 'ws-bridge__water', d: `M ${left - panel / 2 + 60} ${deckY + 120} Q ${(left + right) / 2} ${deckY + 104} ${right + panel / 2 - 60} ${deckY + 120}` }));
  const fills = svgEl('g', { class: 'ws-bridge__fills' });
  const panelEls = panels.map((p) => {
    const el = svgEl('polygon', { class: `ws-bridge__panel ws-bridge__panel--${p.kind}`, points: p.pts.map(P).join(' ') });
    fills.appendChild(el);
    return { ...p, el };
  });
  const members = svgEl('g', { class: 'ws-bridge__members' });
  const memberList = [];
  const addMember = (a, b) => {
    const line = svgEl('line', { class: 'ws-bridge__member', x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1) });
    members.appendChild(line);
    memberList.push({ line, length: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  };
  addMember([left - panel / 2, deckY], [right + panel / 2, deckY]);                        // the deck
  addMember([left + panel / 2, topY], [right - panel / 2, topY]);                         // the top chord
  addMember([left - panel / 2, deckY], [left + panel / 2, topY]);
  addMember([right + panel / 2, deckY], [right - panel / 2, topY]);
  addMember([left + panel / 2, topY], [left + panel / 2, deckY]);
  addMember([right - panel / 2, topY], [right - panel / 2, deckY]);
  for (let i = 0; i < n; i += 1) { addMember(bottom[i], top[i]); addMember(top[i], bottom[i + 1]); }
  const nodes = svgEl('g', { class: 'ws-bridge__nodes' });
  for (const p of [...bottom, ...top, [left - panel / 2, deckY], [right + panel / 2, deckY]]) nodes.appendChild(svgEl('circle', { class: 'ws-bridge__node', cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 6 }));
  svg.append(ground, fills, members, nodes);
  overlayEl.appendChild(svg);
  for (const m of memberList) { m.line.style.strokeDasharray = `${m.length} ${m.length}`; m.line.style.strokeDashoffset = String(m.length); }
  return {
    element: svg,
    /** Draws the banks, then each member with the pen. */
    async draw({ audio, perMemberMs = 170 } = {}) {
      svg.classList.add('is-drawing');
      for (const m of memberList) {
        if (reduced()) { m.line.style.strokeDashoffset = '0'; continue; }
        m.line.animate([{ strokeDashoffset: m.length }, { strokeDashoffset: 0 }], { duration: perMemberMs * 2, easing: 'ease-in-out', fill: 'forwards' });
        audio?.play('pencil', { seconds: perMemberMs / 1000 });
        await new Promise((r) => setTimeout(r, perMemberMs));
      }
      await new Promise((r) => setTimeout(r, reduced() ? 0 : perMemberMs * 2));
      for (const m of memberList) { m.line.style.strokeDasharray = ''; m.line.style.strokeDashoffset = ''; m.line.getAnimations?.().forEach((a) => a.cancel()); }
      svg.classList.remove('is-drawing');
      svg.classList.add('is-drawn');
    },
    /** Lights the panels of one kind one after another ('equilateral' | 'right'). */
    async lightPanels(kind, { gapMs = 140 } = {}) {
      for (const p of panelEls.filter((q) => q.kind === kind)) {
        p.el.classList.add('is-lit');
        await new Promise((r) => setTimeout(r, reduced() ? 0 : gapMs));
      }
    },
    remove: () => leave(svg, 400),
  };
}

/* ---------- The ghost hand: shows the gesture after a moment of idling, and carries the help ---------- */
const HAND_SVG = `<svg class="ws-ghost__hand" viewBox="-4 -4 76 90" aria-hidden="true"><path d="M20 7c0-3.6 2.9-6.5 6.5-6.5S33 3.4 33 7v25.5l3.4-1.3c3.2-1.2 6.8.3 8.1 3.4l.3.7 2.7-1c3.2-1.1 6.7.4 8 3.6l.4 1 2-.6c3.3-1 6.8.8 7.8 4.1.2.7.3 1.4.3 2.1V58c0 11.6-9.4 21-21 21h-6.4c-7.8 0-15-4.3-18.6-11.3L2.6 47.4c-1.6-3.1-.4-6.9 2.7-8.5 2.8-1.5 6.2-.7 8.1 1.8L20 49V7z" fill="#F7F1E4" stroke="#233F54" stroke-width="3.2" stroke-linejoin="round"/><path d="M33 33v12M45 35v10M55 38v8" stroke="#233F54" stroke-width="2.6" stroke-linecap="round" opacity=".55"/></svg>`;
export function createGhostHand({ hostEl }) {
  const root = element('div', 'ws-ghost', `<span class="ws-ghost__card"></span><span class="ws-ghost__dot"></span>${HAND_SVG}`);
  const cardEl = root.querySelector('.ws-ghost__card');
  root.hidden = true;
  hostEl.appendChild(root);
  let anim = null;
  const at = ([x, y], extra = {}) => ({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, ...extra });
  /** Appear on the first point, press, travel through the rest, hold, fade. */
  function dragFrames(pts) {
    const step = 0.62 / Math.max(1, pts.length - 1);
    const frames = [at(pts[0], { opacity: 0, offset: 0 }), at(pts[0], { opacity: 1, offset: 0.12 }), at(pts[0], { opacity: 1, offset: 0.22 })];
    pts.slice(1).forEach((p, i) => frames.push(at(p, { opacity: 1, offset: 0.22 + step * (i + 1) })));
    frames.push(at(pts[pts.length - 1], { opacity: 1, offset: 0.9 }), at(pts[pts.length - 1], { opacity: 0, offset: 1 }));
    return frames;
  }
  function play(frames, duration, { pressed = false, carrying = false } = {}) {
    anim?.cancel();
    if (reduced()) return Promise.resolve();
    root.hidden = false;
    root.style.transform = '';
    root.classList.toggle('is-dragging', pressed);
    root.classList.toggle('is-carrying', carrying);
    anim = root.animate(frames, { duration, easing: 'ease-in-out', fill: 'forwards' });
    return anim.finished.then(() => { root.hidden = true; }).catch(() => {});
  }
  return {
    element: root,
    /** Press on `from`, carry along `path`, let go at the end. */
    drag(from, ...path) {
      return play(dragFrames([from, ...path]), 1100 + 650 * path.length, { pressed: true });
    },
    /** The same gesture with a small see-through copy of a card (`figure`, an SVG) held above the finger. */
    carry(figure, from, ...path) {
      cardEl.replaceChildren(...(figure ? [figure.cloneNode(true)] : []));
      return play(dragFrames([from, ...path]), 1100 + 650 * path.length, { pressed: true, carrying: true });
    },
    /** Point along the choices one after another (no tap: it never picks one). */
    point(points) {
      if (!points.length) return Promise.resolve();
      const step = 0.8 / points.length;
      const frames = [at(points[0], { opacity: 0, offset: 0 })];
      points.forEach((p, i) => { frames.push(at(p, { opacity: 1, offset: 0.08 + step * i })); frames.push(at([p[0], p[1] + 10], { opacity: 1, offset: 0.08 + step * i + step * 0.45 })); });
      frames.push(at(points[points.length - 1], { opacity: 0, offset: 1 }));
      return play(frames, 900 * points.length + 600);
    },
    /** Follows a point live (the help moving a corner): 'start' shows it pressed, 'end' lets go. */
    follow(point, phase = 'move') {
      anim?.cancel();
      anim = null;
      root.hidden = false;
      root.classList.add('is-dragging');
      root.classList.remove('is-carrying');
      root.style.opacity = '1';
      root.style.transform = `translate(${point[0].toFixed(1)}px, ${point[1].toFixed(1)}px)`;
      if (phase === 'end') setTimeout(() => { root.hidden = true; root.style.opacity = ''; root.classList.remove('is-dragging'); }, reduced() ? 0 : 500);
    },
    stop() { anim?.cancel(); anim = null; root.hidden = true; },
    remove() { this.stop(); root.remove(); },
  };
}
