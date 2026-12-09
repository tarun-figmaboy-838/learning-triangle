/**
 * Runs the Triangle Workshop from its content map, one screen at a time, on one cancellable timeline.
 *
 * Every screen moves through the same states (ENTERING → NARRATING / DEMONSTRATING → WAITING_FOR_INPUT /
 * INTERACTING → CHECKING → FEEDBACK → REINFORCING → TRANSITIONING); the card's data-state gates pointer input,
 * so only one state ever accepts it and animations never fight a tap. Answers also carry a feedback state
 * (ready → interacting → validating → incorrect → retry … → correct | assisted → transitioning): a wrong answer
 * is spoken to, the third one is shown how, and a helped answer is recorded as helped.
 *
 * One triangle model: the live triangle keeps its corners from screen to screen; the camera frames it for each
 * screen (zooming in or out never changes a corner, a length or an angle). Only the learner's drag, or the help
 * after three tries, moves a corner.
 */
import { LEARNING_SCREENS, LEARNING_COPY, SHAPE_TAGS } from './learning-content.js';
import { layoutFromSpec, goalMet, measure, snapVertex, solutionFor } from './triangle-model.js';
import { placeSpec, fitScale } from './triangle-figure.js';
import {
  createPillButton, createBadge, createPraise, createOptions, createTagDock,
  createMultiGrid, createSortBoard, createLabelBoard, createBridgeDrawing, createGhostHand } from './workshop-widgets.js';
import { createSequenceScope, wait, isAbortError, prefersReducedMotion } from '../core/motion.js';

const VIEW = Object.freeze({ width: 1560, height: 640 });
/** Where each layout frames the shape (view px): room left for the name tag, the answers or the column. */
const ROOM = Object.freeze({
  center: { x: 330, y: 34, w: 900, h: 420 },
  stack: { x: 330, y: 18, w: 900, h: 370 },
  side: { x: 40, y: 26, w: 800, h: 560 },
});
const MAX_ZOOM = 1.35;
const LABEL_MARGIN = 62;                   // world px kept round the shape for its lengths
const WORLD_CENTRE = Object.freeze({ cx: 780, cy: 320 });
const DRAG_BOUNDS = Object.freeze({ left: 70, top: 24, right: VIEW.width - 70, bottom: VIEW.height - 70 });
const COLUMN = Object.freeze({ left: 960, top: 96 });   // the answers / tags column beside the shape (side layout)
const SIDE_ORDER = [0, 2, 1];              // left, right, bottom
const CORNER_ORDER = [0, 2, 1];            // top, right, left: clockwise
const FAIL_LIMIT = 3;                      // the third completed wrong try brings the help
/** A shape that meets each drag goal, if the help cannot find a nearby one (never expected). */
const GOAL_FALLBACK = Object.freeze({
  isosceles: { sides: [5, 6, 5] }, equilateral: { sides: [5, 5, 5] },
  right: { angles: [55, 90, 35], base: 5 }, obtuse: { angles: [110, 40, 30], base: 6 },
});
const TAG_TONE = Object.fromEntries(Object.entries(SHAPE_TAGS).map(([key, text]) => [text, key]));

function abortError() {
  const error = new Error('Sequence cancelled');
  error.name = 'AbortError';
  return error;
}
function withSignal(promise, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(abortError()); return; }
    const onAbort = () => reject(abortError());
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then((value) => { signal.removeEventListener('abort', onAbort); resolve(value); }, reject);
  });
}
const lines = (value) => (Array.isArray(value) ? value : value ? [value] : []);

export function createLearningFlow({ board, canvas, audio, fx, gameState, qa = false, manual: manualAtStart = false }) {
  let manual = manualAtStart;                // review aid: no auto-advance, every screen waits for Next
  const scope = createSequenceScope();
  let index = 0;
  let stopped = false;
  let pending = null;                        // a debug jump: the screen to run next
  let resolveNext = null;
  const listeners = new Set();
  const notify = () => { for (const fn of listeners) fn(); };
  let current = null;
  let state = 'ENTERING';
  let feedbackState = 'ready';
  let live = {};                             // widgets of the running screen, for the QA hooks
  let dock = null;                           // the answer tags that carry over L19 → L22
  const results = {};                        // per screen: { attempts, assisted, correct }
  const reduced = () => prefersReducedMotion();
  // While a debug jump is pending the signal stays aborted: scope.cancel() hands out a fresh signal at once, so a
  // step that does not stop on abort (a line of narration) would otherwise carry the old screen on with it.
  const ABORTED = (() => { const c = new AbortController(); c.abort(); return c.signal; })();
  const signal = () => (pending !== null ? ABORTED : scope.signal);
  const pause = (ms) => wait(reduced() ? 0 : ms, signal());

  function setState(name) {
    state = name;
    board.setState(name);
    gameState.update({ learningState: name });
  }
  function setFeedback(name) {
    feedbackState = name;
    board.root.dataset.feedback = name;
  }
  function record(screen, patch) {
    results[screen.id] = { attempts: 0, assisted: false, correct: false, ...(results[screen.id] ?? {}), ...patch };
    gameState.update({ learningResults: { ...results } });
  }

  /* ---------- The ghost hand ---------- */
  /**
   * After `firstMs` without a touch it shows the gesture once, then again every few seconds while the learner
   * idles; any touch on the card puts it away for a while. Returns a stop function.
   */
  function ghostGuide(show, { firstMs = 1400, everyMs = 5200, afterTouchMs = 7000 } = {}) {
    stopGhost();
    const hand = createGhostHand({ hostEl: board.overlayEl });
    let timer = 0;
    const schedule = (ms) => { clearTimeout(timer); timer = setTimeout(() => { if (state === 'INTERACTING' || state === 'WAITING_FOR_INPUT') show(hand); schedule(everyMs); }, ms); };
    const onTouch = () => { hand.stop(); schedule(afterTouchMs); };
    board.root.addEventListener('pointerdown', onTouch, true);
    schedule(firstMs);
    live.ghostStop = () => { clearTimeout(timer); board.root.removeEventListener('pointerdown', onTouch, true); hand.remove(); };
    return live.ghostStop;
  }
  function stopGhost() { live.ghostStop?.(); live.ghostStop = null; }
  function overlayPoint(el) {
    const o = board.overlayEl.getBoundingClientRect();
    const k = o.width / board.overlayEl.offsetWidth || 1;
    const r = el.getBoundingClientRect();
    return [(r.left + r.width / 2 - o.left) / k, (r.top + r.height / 2 - o.top) / k];
  }
  const pointAt = (selector) => (hand) => hand.point([...board.overlayEl.querySelectorAll(selector)].filter((el) => !el.disabled).map(overlayPoint));

  async function clearOverlay({ keepDock = false } = {}) {
    stopGhost();
    const children = [...board.overlayEl.children].filter((child) => !(keepDock && dock && child === dock.element));
    if (!keepDock && dock) dock = null;
    if (children.length) {
      if (!reduced()) {
        children.forEach((child) => child.classList.add('is-leaving'));
        await pause(380).catch(() => {});
      }
      children.forEach((child) => child.remove());
    }
    live = {};
  }

  /* ---------- Framing: the camera, never the corners ---------- */
  const roomOf = (screen) => ROOM[screen.layout] ?? ROOM.center;
  function cameraFor(room, pts = canvas.points) {
    return canvas.cameraToFit(canvas.box(LABEL_MARGIN, pts), room, MAX_ZOOM);
  }
  /**
   * What the camera must keep in view: the triangle, and on a drag screen also the spot the guided corner has to
   * reach (a kept triangle can be big: the equilateral apex over L07's 6 cm base would sit above the drag area).
   */
  function framed(screen, pts) {
    if (screen.kind !== 'drag' || !screen.goal) return pts;
    const target = solutionFor(screen.goal, screen.hintVertex ?? 0, pts, null);
    return target && Number.isFinite(target[0]) && Number.isFinite(target[1]) ? [...pts, target] : pts;
  }
  /** The live triangle's box on the card (view px). */
  function viewBox() {
    const pts = canvas.points.map((p) => canvas.toView(p));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys), cx: (Math.min(...xs) + Math.max(...xs)) / 2 };
  }
  function classificationOf(requires) {
    const m = canvas.measured;
    return ['scalene', 'isosceles', 'equilateral'].includes(requires) ? m.bySides : m.byAngles;
  }
  /** What a screen shows of its triangle at the start (classify screens reveal the angles themselves). */
  function startVisibility(screen) {
    const show = { ...(screen.show ?? {}) };
    if (screen.kind === 'classify') { delete show.angleArcs; delete show.angleLabels; delete show.square; }
    if (screen.questionMarks) show.questionMarks = true;
    return { sides: true, vertices: true, ...show };
  }
  async function prepareTriangle(screen) {
    canvas.clearTools();
    canvas.clearTones();
    canvas.clearEmphasis();
    canvas.clearChips();
    canvas.clearHint();
    canvas.setDrag({ enabled: false, goal: null });
    if (!screen.triangle) {
      // A screen of its own figures (rows, cards, boards): the live triangle leaves, the camera rests.
      await canvas.fadeOut({ signal: signal() });
      canvas.clearFigures();
      canvas.setCamera({ k: 1, tx: 0, ty: 0 });
      return;
    }
    const room = roomOf(screen);
    const shown = canvas.visible.sides;
    const keepable = screen.keep && shown && (!screen.requires || classificationOf(screen.requires) === screen.requires);
    if (keepable) {
      // The same triangle: only the camera moves to frame it for this screen.
      canvas.setVisible(startVisibility(screen), { merge: false });
      await canvas.moveCamera(cameraFor(room, framed(screen, canvas.points)), { duration: 950, signal: signal() });
      return;
    }
    if (shown || canvas.figures.length) {
      await canvas.fadeOut({ signal: signal() });
      canvas.clearFigures();
    }
    canvas.setZoom(1);
    const pts = layoutFromSpec(screen.triangle, { ...WORLD_CENTRE, pxPerCm: canvas.pxPerCm });
    canvas.setPoints(pts);
    canvas.setCamera(cameraFor(room, framed(screen, pts)));
    if (screen.kind === 'draw') {
      canvas.setVisible({ sides: false, vertices: false }, { merge: false, instant: true });
      return;
    }
    if (screen.fresh) {
      // A new example is drawn with the pen, then its measurements appear.
      setState('DEMONSTRATING');
      await canvas.drawIn({ signal: signal() });
    }
    canvas.setVisible(startVisibility(screen), { merge: false });
  }

  /* ---------- Shared beats ---------- */
  /** Speaks a line; `cues` ([{ phrase, run }]) fire on the spoken word; `tone` colours the box (correct / retry). */
  async function narrate(text, options = {}) {
    setState('NARRATING');
    const line = board.narrate(text, options);
    await withSignal(line.finished, signal());
  }
  /** A feedback line: spoken in the box with its tone, without changing the input state. */
  async function say(text, tone) {
    const line = board.narrate(text, { tone });
    await withSignal(line.finished, signal());
  }
  const fire = (fn) => () => { fn().catch(() => {}); };
  async function settle(text = '') {
    setState('REINFORCING');
    if (manual) return;
    await pause(1700 + Math.min(3200, String(text).length * 36));
    setState('TRANSITIONING');
  }
  async function manualGate() {
    if (!manual) return;
    setState('WAITING_FOR_INPUT');
    notify();
    await withSignal(new Promise((resolve) => { resolveNext = resolve; }), signal());
    resolveNext = null;
    setState('TRANSITIONING');
  }
  /** A tag / praise centred under the live triangle (view px), clear of its lengths. */
  function underTriangle(offset = 70) {
    const box = viewBox();
    return { left: Math.round(box.cx), top: Math.round(Math.min(box.bottom + offset, VIEW.height - 64)), center: true };
  }
  function nameTag(text, tone) {
    audio.play('stamp');
    return createBadge({ overlayEl: board.overlayEl, text, tone, at: underTriangle() });
  }
  async function pulseLabelsInOrder(indices, gapMs = 600) {
    for (const i of indices) {
      canvas.pulseSide(i);
      canvas.pulseSideLabel(i);
      audio.play('bloop');
      await pause(gapMs);
    }
  }
  async function pulseAnglesInOrder(indices, gapMs = 600) {
    for (const i of indices) {
      canvas.pulseAngle(i);
      audio.play('bloop');
      await pause(gapMs);
    }
  }
  const equalSideIndices = () => canvas.measured.equalSides.map((equal, i) => (equal ? i : -1)).filter((i) => i >= 0);
  /** Points the learner back at the measurements the answer rests on. */
  async function reinforce(kind) {
    const m = canvas.measured;
    if (kind === 'sides') await pulseLabelsInOrder(SIDE_ORDER, 480);
    else if (kind === 'angles') await pulseAnglesInOrder(CORNER_ORDER, 480);
    else if (kind === 'equalSides') { canvas.emphasiseSides(equalSideIndices()); await pulseLabelsInOrder(equalSideIndices(), 480); }
    else if (kind === 'rightAngle' && m.rightAt >= 0) { canvas.emphasiseAngles([m.rightAt]); await pulseAnglesInOrder([m.rightAt]); }
    else if (kind === 'obtuseAngle' && m.obtuseAt >= 0) { canvas.emphasiseAngles([m.obtuseAt]); await pulseAnglesInOrder([m.obtuseAt]); }
    await pause(200);
    canvas.clearEmphasis();
  }
  const FOOT = VIEW.height - 84;
  async function continueButton({ text = LEARNING_COPY.continue, tone = 'continue', top = FOOT } = {}) {
    await pause(300);
    setState('WAITING_FOR_INPUT');
    let resolvePressed;
    const pressed = new Promise((resolve) => { resolvePressed = resolve; });
    const button = createPillButton({ overlayEl: board.overlayEl, text, tone, at: { center: true, top }, onPress: () => { audio.play('uiTap'); resolvePressed(); } });
    live.continue = button;
    await withSignal(pressed, signal());
    button.pressOnce();
    setState('TRANSITIONING');
    setFeedback('transitioning');
    await button.remove();
    live.continue = null;
  }

  /* ---------- Example rows (L03, recalls, T01): figures drawn side by side on the card ---------- */
  const SLOTS = [300, 780, 1260];
  function rowItems(specs, { labels = null, ticks = false, arcs = false, cy = 262, slotW = 420, slotH = 330 } = {}) {
    const pad = labels ? 64 : 30;
    const scale = Math.min(...specs.map((spec) => fitScale(spec, slotW, slotH, pad)));
    return specs.map((spec, i) => ({
      vertices: placeSpec(spec, { cx: SLOTS[i], cy, pxPerCm: scale }),
      pxPerCm: scale, labels, ticks, arcs, square: true,
      stroke: (7 * scale) / canvas.basePxPerCm,            // thin; at the zoom it matches the live triangle
      labelSize: 26, radius: 40,
    }));
  }
  /**
   * The camera move into figure `k` that ends exactly where the live triangle (`spec`, about to replace it) will
   * sit in `room`; then the live one takes its place. Same shape, same place: the cut cannot be seen.
   */
  async function zoomIntoFigure(k, spec, room, { duration = 1500 } = {}) {
    const figure = canvas.figures[k];
    const livePts = layoutFromSpec(spec, { ...WORLD_CENTRE, pxPerCm: canvas.basePxPerCm });
    const target = cameraFor(room, livePts);
    // The live corners are the figure's, scaled by r and shifted by c: P = r·F + c. Seen through `target`,
    // P lands at target.k·(r·F + c) + target.t, so the end camera is k = target.k·r, t = target.k·c + target.t.
    const r = canvas.basePxPerCm / figure.item.pxPerCm;
    const c = [livePts[0][0] - r * figure.vertices[0][0], livePts[0][1] - r * figure.vertices[0][1]];
    const end = { k: target.k * r, tx: target.k * c[0] + target.tx, ty: target.k * c[1] + target.ty };
    canvas.focusFigure(k);
    audio.play('whoosh');
    await canvas.moveCamera(end, { duration, signal: signal() });
    canvas.setZoom(1);
    canvas.setPoints(livePts);
    canvas.setCamera(target);
    canvas.setVisible({ sides: true, vertices: true }, { merge: false, instant: true });
    canvas.clearFigures();
  }

  /* ---------- Drags: attempts, feedback, help after three ---------- */
  /**
   * One drag task. A completed release that misses the goal counts as a try; the first two get "Not quite. Try
   * again.", the third brings "Let me show you." and the help moves the corner. Returns { assisted, attempts }.
   */
  async function dragTask(screen) {
    const goal = screen.goal;
    const hintVertex = screen.hintVertex ?? 0;
    let failures = 0;
    let hintTimer = 0;
    const showHint = () => { if (!canvas.isDragging) canvas.showHint(hintVertex); };
    if (screen.hintAfterMs) hintTimer = setTimeout(showHint, screen.hintAfterMs);
    else showHint();
    const ghost = () => ghostGuide((hand) => { const path = canvas.ghostPath(hintVertex); if (path && !canvas.isDragging) hand.drag(...path); }, { firstMs: screen.hintAfterMs ? 9000 : 2200 });
    ghost();
    try {
      for (;;) {
        setState('INTERACTING');
        setFeedback('interacting');
        let resolveRelease;
        const released = new Promise((resolve) => { resolveRelease = resolve; });
        canvas.setDrag({
          enabled: true, goal, bounds: DRAG_BOUNDS, silentSnaps: Boolean(screen.silentSnaps),
          onPick: () => { setFeedback('interacting'); },
          onRelease: (m, info) => { if (info.moved || info.goalMet) resolveRelease(info); },
        });
        const info = await withSignal(released, signal());
        canvas.setDrag({ enabled: false });
        setState('CHECKING');
        setFeedback('validating');
        if (info.goalMet) return { assisted: false, attempts: failures + 1 };
        failures += 1;
        record(screen, { attempts: failures });
        setState('FEEDBACK');
        setFeedback('incorrect');
        audio.play('softNo');
        if (failures >= FAIL_LIMIT) {
          clearTimeout(hintTimer);
          canvas.clearHint();
          stopGhost();
          setFeedback('assisted');
          await say(LEARNING_COPY.feedback.assist, 'assist');
          const hand = createGhostHand({ hostEl: board.overlayEl });
          live.helpHand = hand;
          const ok = await canvas.demonstrate(goal, hintVertex, { signal: signal(), onPoint: (p, phase) => hand.follow(p, phase) });
          if (!ok || !goalMet(goal, canvas.measured)) {
            await canvas.morphTo(layoutFromSpec(GOAL_FALLBACK[goal], { ...WORLD_CENTRE, pxPerCm: canvas.pxPerCm }), { duration: 900, signal: signal() });
          }
          await pause(500);
          hand.remove();
          return { assisted: true, attempts: failures };
        }
        await say(LEARNING_COPY.feedback.retry, 'retry');
        setFeedback('retry');
        if (screen.instruction ?? screen.narration) board.showText(lines(screen.instruction ?? screen.narration).at(-1));
        if (failures === FAIL_LIMIT - 1) showHint();      // the second miss: the way to go is shown again
      }
    } finally {
      clearTimeout(hintTimer);
      canvas.setDrag({ enabled: false, goal: null });
      canvas.clearHint();
      stopGhost();
    }
  }
  /** The goal's defining parts light up (the matching sides, the right / obtuse corner). */
  async function showGoal(goal, gapMs = 320) {
    const m = canvas.measured;
    if (goal === 'isosceles' || goal === 'equilateral') {
      canvas.emphasiseSides(equalSideIndices());
      await pulseLabelsInOrder(equalSideIndices(), gapMs);
    } else if (goal === 'right' && m.rightAt >= 0) {
      canvas.emphasiseAngles([m.rightAt]);
      await pulseAnglesInOrder([m.rightAt], gapMs);
    } else if (goal === 'obtuse' && m.obtuseAt >= 0) {
      canvas.emphasiseAngles([m.obtuseAt]);
      await pulseAnglesInOrder([m.obtuseAt], gapMs);
    }
  }

  /* ---------- Questions: one answer, spoken feedback ---------- */
  /**
   * Waits for the right option. A wrong one turns red, is spoken to and stays out; after three wrong picks the
   * right one is shown. Returns { assisted, attempts }.
   */
  async function answerLoop(screen, question, options) {
    let failures = 0;
    for (;;) {
      setState('WAITING_FOR_INPUT');
      setFeedback('interacting');
      options.setEnabled(true);
      let resolveAnswer;
      const picked = new Promise((resolve) => { resolveAnswer = resolve; });
      live.resolveAnswer = resolveAnswer;
      const option = await withSignal(picked, signal());
      options.setEnabled(false);
      setState('CHECKING');
      setFeedback('validating');
      if (option === question.correct) return { assisted: false, attempts: failures + 1 };
      failures += 1;
      setState('FEEDBACK');
      setFeedback('incorrect');
      audio.play('softNo');
      await options.markIncorrect(option);
      if (failures >= FAIL_LIMIT) {
        setFeedback('assisted');
        await say(LEARNING_COPY.feedback.assist, 'assist');
        return { assisted: true, attempts: failures };
      }
      await say(question.wrong ?? LEARNING_COPY.feedback.retry, 'retry');
      setFeedback('retry');
      await reinforce(question.reinforce);
      board.showText(question.prompt);
    }
  }

  /* ---------- Screen kinds ---------- */
  const runners = {
    async draw(screen) {
      setState('DEMONSTRATING');
      await canvas.drawIn({ signal: signal() });
      await narrate(screen.narration, { focus: screen.focus, cues: [{ phrase: 'triangle', run: () => { canvas.pulseAll(); canvas.sparkleVertices(); } }] });
      await settle(screen.narration);
    },

    async count(screen) {
      setState('DEMONSTRATING');
      let counting = Promise.resolve();
      const countSides = async () => {
        for (const i of SIDE_ORDER) {
          canvas.emphasiseSides([i]);
          canvas.pulseSide(i);
          audio.play('bloop');
          await canvas.showCountChip(i, String(SIDE_ORDER.indexOf(i) + 1));
          await pause(600);
        }
      };
      const spoken = board.narrate(screen.narration, { focus: screen.focus, cues: [
        { phrase: 'closed', run: () => { canvas.emphasiseSides([0, 1, 2]); canvas.pulseAll(); setTimeout(() => canvas.clearEmphasis(), 500); } },
        { phrase: '3', run: () => { counting = countSides(); } },
      ] });
      setState('NARRATING');
      await withSignal(spoken.finished, signal());
      await withSignal(counting, signal());
      await pause(300);
      canvas.clearEmphasis();
      canvas.pulseAll();
      await settle(screen.narration);
      canvas.clearChips();
    },

    /** PDF L03: three different triangles are drawn left to right; then the camera moves into the first. */
    async types(screen) {
      setState('DEMONSTRATING');
      const items = rowItems(screen.figures);
      let resolveExplore;
      const exploreSaid = new Promise((resolve) => { resolveExplore = resolve; });
      const drawing = canvas.showFigures(items, { draw: true, signal: signal(), gapMs: 160 });
      const spoken = board.narrate(screen.narration, { cues: [{ phrase: 'explore', run: () => resolveExplore() }] });
      setState('NARRATING');
      // The move into the first starts on "Let's explore them!", once all three are drawn.
      await withSignal(drawing, signal());
      await withSignal(Promise.race([exploreSaid, spoken.finished]), signal());
      setState('DEMONSTRATING');
      await zoomIntoFigure(0, screen.next.triangle, ROOM[screen.next.layout ?? 'center']);
      await withSignal(spoken.finished, signal());
      await settle('');
    },

    async measureSides(screen) {
      setState('DEMONSTRATING');
      await narrate(screen.narration, { focus: screen.focus });
      for (const i of SIDE_ORDER) {
        await canvas.measureSide(i, { signal: signal() });
        await pause(240);
      }
      await settle(screen.narration);
    },

    /** "But what about their angles?": the sides recalled, then the camera moves into the first, with a "?" in each corner. */
    async bridgeAngles(screen) {
      setState('DEMONSTRATING');
      const [first, second] = lines(screen.narration);
      const items = rowItems(screen.figures.map((f) => f.spec), { labels: 'sides', ticks: true });
      const drawing = canvas.showFigures(items, { draw: true, signal: signal(), gapMs: 160 });
      await narrate(first, { focus: 'sides' });
      await withSignal(drawing, signal());
      await narrate(second, { focus: 'angles' });
      await zoomIntoFigure(0, screen.next.triangle, ROOM[screen.next.layout ?? 'center']);
      await canvas.popQuestionMarks({ signal: signal() });
      await settle('');
    },

    async measureAngles(screen) {
      setState('DEMONSTRATING');
      await narrate(screen.narration, { focus: screen.focus });
      for (const i of CORNER_ORDER) {
        await canvas.measureAngle(i, { signal: signal() });
        await pause(240);
      }
      canvas.setVisible({ questionMarks: false });
      await settle(screen.narration);
    },

    async compare90(screen) {
      setState('DEMONSTRATING');
      // Each corner is laid against a dashed 90° corner: every one is smaller.
      const eachAngle = async () => {
        for (const i of CORNER_ORDER) {
          canvas.emphasiseAngles([i]);
          canvas.pulseAngle(i);
          audio.play('bloop');
          await canvas.compare90(i, { signal: signal(), holdMs: 650 });
        }
        canvas.clearEmphasis();
      };
      let comparing = Promise.resolve();
      const spoken = board.narrate(screen.narration, { focus: screen.focus, cues: [
        { phrase: 'All three angles', run: () => { comparing = eachAngle(); } },
        { phrase: 'acute', run: () => { canvas.emphasiseAngles([0, 1, 2]); CORNER_ORDER.forEach((i) => canvas.pulseAngle(i)); } },
      ] });
      setState('NARRATING');
      await withSignal(spoken.finished, signal());
      await withSignal(comparing, signal()).catch((error) => { if (isAbortError(error)) throw error; });
      await pause(300);
      canvas.clearEmphasis();
      await settle(screen.narration);
    },

    async question(screen) {
      const { question } = screen;
      const box = viewBox();
      const options = createOptions({
        overlayEl: board.overlayEl, prompt: question.prompt, options: question.options, audio,
        at: { top: Math.round(Math.min(VIEW.height - 92, box.bottom + 74)) }, layout: 'row',
        onSelect: (option) => live.resolveAnswer?.(option),
      });
      options.setEnabled(false);
      live.options = options;
      await narrate(question.prompt);
      ghostGuide(pointAt('.ws-option'), { firstMs: 7000 });
      const outcome = await answerLoop(screen, question, options);
      stopGhost();
      setState('FEEDBACK');
      setFeedback(outcome.assisted ? 'assisted' : 'correct');
      record(screen, { attempts: outcome.attempts, assisted: outcome.assisted, correct: true });
      audio.play('correct');
      options.markCorrect(question.correct);
      await say(question.right ?? LEARNING_COPY.feedback.correct, 'correct');
      await reinforce(question.reinforce);
      await settle('');
      await options.remove();
    },

    async discover(screen) {
      setState('DEMONSTRATING');
      const m = canvas.measured;
      const highlight = async () => {
        if (screen.tones) {
          for (const i of SIDE_ORDER) {
            canvas.setTone(i, screen.tones[SIDE_ORDER.indexOf(i)]);
            canvas.pulseSide(i);
            canvas.pulseSideLabel(i);
            audio.play('bloop');
            await pause(480);
          }
        }
        if (screen.highlightEqual) {
          const equal = equalSideIndices();
          canvas.emphasiseSides(equal);
          await pulseLabelsInOrder(equal, 460);
        }
        if (screen.highlightAngles) {
          const which = screen.highlightAngles === 'right' ? [m.rightAt] : screen.highlightAngles === 'obtuse' ? [m.obtuseAt] : screen.highlightAngles;
          canvas.emphasiseAngles(which.filter((i) => i >= 0));
          await pulseAnglesInOrder(which.filter((i) => i >= 0), 460);
        }
      };
      const cues = [
        { phrase: screen.cues?.highlight ?? screen.narration.split(' ')[0], run: fire(highlight) },
        { phrase: screen.cues?.name ?? screen.badge.toLowerCase(), run: () => { live.badge ??= nameTag(screen.badge, screen.tone); } },
      ];
      await narrate(screen.narration, { focus: screen.focus, cues });
      live.badge ??= nameTag(screen.badge, screen.tone);
      await settle(screen.narration);
      canvas.clearEmphasis();
    },

    async drag(screen) {
      for (const line of lines(screen.narration)) {
        await narrate(line);
        await pause(420);
      }
      if (screen.instruction) await narrate(screen.instruction);
      const outcome = await dragTask(screen);
      setState('FEEDBACK');
      setFeedback(outcome.assisted ? 'assisted' : 'correct');
      record(screen, { attempts: outcome.attempts, assisted: outcome.assisted, correct: true });
      canvas.sparkleVertices();
      audio.play(outcome.assisted ? 'snapEqual' : 'correct');
      await showGoal(screen.goal);
      const success = screen.success ?? {};
      let line;
      if (outcome.assisted) {
        // Helped: the result is named, never praised.
        if (success.badge) live.badge = nameTag(success.badge, success.tone);
        line = screen.assisted?.narration ?? LEARNING_COPY.feedback.correct;
        await narrate(line, { tone: 'correct' });
      } else {
        if (success.praise) { audio.play('chime'); live.praise = createPraise({ overlayEl: board.overlayEl, text: success.praise, at: underTriangle() }); }
        line = success.narration;
        await narrate(line, { tone: 'correct', cues: success.badge ? [{ phrase: success.name ?? success.badge.toLowerCase(), run: () => { live.badge ??= nameTag(success.badge, success.tone); } }] : null });
        if (success.badge) live.badge ??= nameTag(success.badge, success.tone);
      }
      if (screen.id.startsWith('CFU')) await continueButton();      // a checkpoint moves on at the learner's tap
      else await settle(line);
      canvas.clearEmphasis();
    },

    /** A recap row: the three kinds drawn side by side, each named on its word. */
    async recall(screen) {
      setState('DEMONSTRATING');
      const bySides = screen.by === 'sides';
      const items = rowItems(screen.figures.map((f) => f.spec), bySides ? { labels: 'sides', ticks: true } : { labels: 'angles', arcs: true });
      await canvas.showFigures(items, { draw: true, signal: signal(), gapMs: 120 });
      const tags = [];
      const nameFigure = (k) => {
        if (tags[k]) return;
        const f = screen.figures[k];
        const pts = canvas.figures[k].vertices.map((p) => canvas.toView(p));
        const bottom = Math.max(...pts.map((p) => p[1]));
        canvas.figures[k].group.classList.add('is-named');
        canvas.figures.forEach((g, i) => g.group.classList.toggle('is-receding', i !== k && !tags[i]));
        audio.play('stamp');
        tags[k] = createBadge({ overlayEl: board.overlayEl, text: f.name, tone: f.tone, at: { left: SLOTS[k], top: Math.round(Math.min(VIEW.height - 64, bottom + (bySides ? 58 : 34))), center: true } });
      };
      await narrate(screen.narration, { cues: screen.figures.map((f, k) => ({ phrase: f.cue, run: () => nameFigure(k) })) });
      screen.figures.forEach((_, k) => nameFigure(k));
      canvas.figures.forEach((g) => g.group.classList.remove('is-receding'));
      await settle(screen.narration);
    },

    /** CFU01: every triangle on the bench, three trays below; a wrong tray is spoken to; help after three. */
    async sort(screen) {
      await narrate(screen.narration);
      setState('INTERACTING');
      setFeedback('interacting');
      const misses = new Map();
      let failures = 0;
      let busy = false;
      let resolveDone;
      const done = new Promise((resolve) => { resolveDone = resolve; });
      const sorter = createSortBoard({
        overlayEl: board.overlayEl, cards: screen.cards, bins: screen.bins, audio,
        onDrop: (cardId, binId) => {
          const card = screen.cards.find((c) => c.id === cardId);
          const ok = card?.answer === binId;
          if (!ok) {
            failures += 1;
            misses.set(cardId, (misses.get(cardId) ?? 0) + 1);
            record(screen, { attempts: failures });
            onMiss(card);
          }
          return ok;
        },
        onAllSorted: () => resolveDone(),
      });
      live.sorter = sorter;
      async function onMiss(card) {
        if (busy) return;
        busy = true;
        sorter.setEnabled(false);
        stopGhost();
        try {
          setState('FEEDBACK');
          setFeedback('incorrect');
          if (misses.get(card.id) >= FAIL_LIMIT) {
            setFeedback('assisted');
            record(screen, { assisted: true });
            await say(LEARNING_COPY.feedback.assist, 'assist');
            const hand = createGhostHand({ hostEl: board.overlayEl });
            await sorter.assist(card.id, card.answer, { hand });
            hand.remove();
          } else {
            await say(screen.wrong, 'retry');
            setFeedback('retry');
          }
          board.showText(screen.narration);
          setState('INTERACTING');
          setFeedback('interacting');
          sorter.setEnabled(true);
        } catch (error) {
          if (!isAbortError(error)) console.error('[learning] sort feedback', error);
        } finally {
          busy = false;
        }
      }
      ghostGuide((hand) => { const path = sorter.ghostPath(); if (path && !busy) hand.carry(path.figure, path.from, path.to); }, { firstMs: 3000 });
      await withSignal(done, signal());
      stopGhost();
      while (busy) await pause(100);
      sorter.setEnabled(false);
      setState('FEEDBACK');
      const assisted = results[screen.id]?.assisted ?? false;
      setFeedback(assisted ? 'assisted' : 'correct');
      record(screen, { correct: true });
      audio.play('correct');
      await pause(500);
      await narrate(screen.success, { tone: 'correct' });
      // The trays fill the foot of the board (sortLayout: top 404, 190 tall), so Continue takes the emptied bench
      // above them instead of covering a tray's name.
      await continueButton({ top: 300 });
    },

    /** CFU03: pick every acute-angled triangle; CHECK; wrong or missing picks are spoken to; help after three. */
    async multi(screen) {
      await narrate(screen.narration);
      setState('INTERACTING');
      setFeedback('interacting');
      let resolveChecked;
      let checked = new Promise((resolve) => { resolveChecked = resolve; });
      const grid = createMultiGrid({ overlayEl: board.overlayEl, cards: screen.cards, audio, onChange: (selection) => check.setEnabled(selection.size > 0) });
      const check = createPillButton({ overlayEl: board.overlayEl, text: LEARNING_COPY.check, tone: 'check', at: { center: true, top: FOOT }, enabled: false, onPress: () => { audio.play('uiTap'); resolveChecked(); } });
      live.grid = grid;
      live.check = check;
      ghostGuide(pointAt('.ws-pick'), { firstMs: 7000 });
      let failures = 0;
      let assisted = false;
      for (;;) {
        await withSignal(checked, signal());
        setState('CHECKING');
        setFeedback('validating');
        grid.setEnabled(false);
        check.setEnabled(false);
        const picked = [...grid.selection].sort();
        const correct = [...screen.correct].sort();
        if (picked.join() === correct.join()) break;
        failures += 1;
        record(screen, { attempts: failures });
        setState('FEEDBACK');
        setFeedback('incorrect');
        audio.play('softNo');
        await grid.shakeWrong(screen.correct);
        if (failures >= FAIL_LIMIT) {
          setFeedback('assisted');
          assisted = true;
          await say(LEARNING_COPY.feedback.assist, 'assist');
          grid.selectOnly(screen.correct);
          audio.play('snapEqual');
          await pause(700);
          break;
        }
        await say(screen.wrong, 'retry');
        setFeedback('retry');
        board.showText(screen.narration);
        checked = new Promise((resolve) => { resolveChecked = resolve; });
        setState('INTERACTING');
        setFeedback('interacting');
        grid.setEnabled(true);
        check.setEnabled(grid.selection.size > 0);
      }
      stopGhost();
      setState('FEEDBACK');
      setFeedback(assisted ? 'assisted' : 'correct');
      record(screen, { attempts: failures + (assisted ? 0 : 1), assisted, correct: true });
      audio.play('correct');
      grid.markResult(screen.correct);
      await check.remove();
      live.check = null;
      await narrate(screen.success, { tone: 'correct' });
      await continueButton();
    },

    /**
     * L19 / L20 / CFU05: the triangle on the left, the answers in a column on the right. The chosen answer stays
     * as a tag (the others leave); the angles are revealed for the angle question, asked below the first tag.
     */
    async classify(screen) {
      ensureDock(screen);
      if (screen.narration) await narrate(screen.narration);
      const questions = screen.questions ?? [screen.question];
      const tags = screen.tags ?? [];
      let attempts = 0;
      let assisted = false;
      for (const [q, question] of questions.entries()) {
        const angleStep = (screen.step === 'angles') || Boolean(question.reveal);
        if (angleStep) await revealAngles();
        const top = COLUMN.top + dock.tags.length * 84 + (dock.tags.length ? 30 : 0);
        const options = createOptions({
          overlayEl: board.overlayEl, prompt: question.prompt, options: question.options, audio,
          at: { left: COLUMN.left, top }, layout: 'column',
          onSelect: (option) => live.resolveAnswer?.(option),
        });
        options.setEnabled(false);
        live.options = options;
        await narrate(question.prompt);
        ghostGuide(pointAt('.ws-option'), { firstMs: 7000 });
        const outcome = await answerLoop(screen, question, options);
        stopGhost();
        setState('FEEDBACK');
        setFeedback(outcome.assisted ? 'assisted' : 'correct');
        attempts += outcome.attempts;
        assisted ||= outcome.assisted;
        record(screen, { attempts, assisted, correct: q === questions.length - 1 });
        audio.play('correct');
        options.markCorrect(question.correct);
        await pause(380);
        const tone = tags[q]?.tone ?? TAG_TONE[question.correct];
        const tag = await options.keepAsTag(question.correct, { tone });
        if (tag) { await dock.adopt(tag); audio.play('stamp'); }
        options.element.remove();
        await say(question.right ?? LEARNING_COPY.feedback.correct, 'correct');
        await reinforce(question.reinforce);
      }
      if (screen.success) {
        const m = canvas.measured;
        const cues = [];
        if (screen.success.cues?.sides) cues.push({ phrase: screen.success.cues.sides, run: () => { canvas.emphasiseSides([0, 1, 2]); dock.pulse(0); } });
        if (screen.success.cues?.angles) cues.push({ phrase: screen.success.cues.angles, run: () => { canvas.clearEmphasis(); if (m.obtuseAt >= 0) canvas.emphasiseAngles([m.obtuseAt]); else if (m.rightAt >= 0) canvas.emphasiseAngles([m.rightAt]); dock.pulse(1); } });
        await narrate(screen.success.narration, { tone: 'correct', cues });
        await pause(300);
        canvas.clearEmphasis();
        await continueButton();
      } else {
        await settle('');
      }
    },

    /** L21 / L22: the two tags move under the triangle; each lights its side or its angle on its word. */
    async dualTags(screen) {
      ensureDock(screen);
      const box = viewBox();
      await dock.moveTo({ left: Math.round(box.cx), top: Math.round(Math.min(VIEW.height - 70, box.bottom + 70)) }, { row: true });
      const m = canvas.measured;
      await narrate(screen.narration, { focus: screen.focus, cues: [
        { phrase: screen.cues.sides, run: () => { canvas.clearEmphasis(); canvas.emphasiseSides(equalSideIndices()); equalSideIndices().forEach((i) => canvas.pulseSideLabel(i)); dock.pulse(0); audio.play('bloop'); } },
        { phrase: screen.cues.angles, run: () => { canvas.clearEmphasis(); if (m.rightAt >= 0) { canvas.emphasiseAngles([m.rightAt]); canvas.pulseAngle(m.rightAt); } dock.pulse(1); audio.play('bloop'); } },
      ] });
      await pause(400);
      canvas.clearEmphasis();
      await settle(screen.narration);
    },

    /** CFU06: two triangles, four tags; each triangle takes one tag for its sides and one for its angles. */
    async label(screen) {
      await narrate(screen.narration);
      setState('INTERACTING');
      setFeedback('interacting');
      let failures = 0;
      let busy = false;
      let resolveDone;
      const done = new Promise((resolve) => { resolveDone = resolve; });
      const boardEl = createLabelBoard({
        overlayEl: board.overlayEl, shapes: screen.shapes, tags: screen.tags, audio,
        onPlace: (tagId, shapeId, ok) => { if (!ok) { failures += 1; record(screen, { attempts: failures }); onMiss(); } },
        onComplete: () => resolveDone(),
      });
      live.labels = boardEl;
      async function onMiss() {
        if (busy) return;
        busy = true;
        boardEl.setEnabled(false);
        stopGhost();
        try {
          setState('FEEDBACK');
          setFeedback('incorrect');
          if (failures >= FAIL_LIMIT) {
            setFeedback('assisted');
            record(screen, { assisted: true });
            await say(LEARNING_COPY.feedback.assist, 'assist');
            const hand = createGhostHand({ hostEl: board.overlayEl });
            await boardEl.assistAll({ hand });
            hand.remove();
          } else {
            await say(screen.wrong, 'retry');
            setFeedback('retry');
            board.showText(screen.narration);
          }
          setState('INTERACTING');
          setFeedback('interacting');
          boardEl.setEnabled(true);
        } catch (error) {
          if (!isAbortError(error)) console.error('[learning] label feedback', error);
        } finally {
          busy = false;
        }
      }
      ghostGuide((hand) => { const path = boardEl.ghostPath(); if (path && !busy) hand.drag(path.from, path.to); }, { firstMs: 4000 });
      await withSignal(done, signal());
      stopGhost();
      while (busy) await pause(100);
      boardEl.setEnabled(false);
      const assisted = results[screen.id]?.assisted ?? false;
      setState('FEEDBACK');
      setFeedback(assisted ? 'assisted' : 'correct');
      record(screen, { correct: true });
      audio.play('correct');
      if (!assisted && screen.success.praise) {
        audio.play('chime');
        live.praise = createPraise({ overlayEl: board.overlayEl, text: screen.success.praise, at: { left: VIEW.width / 2, top: 420, center: true } });
      }
      await narrate(screen.success.narration, { tone: 'correct' });
      await continueButton();
    },

    /** The handoff: a truss bridge is drawn on the blueprint from the lesson's triangles; then to the game. */
    async handoff(screen) {
      setState('DEMONSTRATING');
      const [first, second] = lines(screen.narration);
      const bridge = createBridgeDrawing({ overlayEl: board.overlayEl });
      live.bridge = bridge;
      const drawing = bridge.draw({ audio });
      await narrate(first, { focus: 'triangle frames' });
      await withSignal(drawing, signal());
      audio.play('bloop');
      await withSignal(bridge.lightPanels('equilateral'), signal());
      audio.play('bloop');
      await withSignal(bridge.lightPanels('right'), signal());
      await pause(300);
      fx?.confetti?.(40);
      audio.play('celebration');
      await narrate(second);
      record(screen, { correct: true });
      await continueButton({ text: screen.cta, tone: 'go' });
    },
  };

  /** The tags of L19 → L22: kept across the screens; a debug jump into the middle makes the ones already answered. */
  function ensureDock(screen) {
    if (!dock) dock = createTagDock({ overlayEl: board.overlayEl, at: { left: COLUMN.left, top: COLUMN.top } });
    live.dock = dock;
    const need = screen.kind === 'dualTags' ? screen.tags : screen.step === 'angles' ? [LEARNING_SCREENS.find((s) => s.id === 'L19').question.correct] : [];
    need.forEach((tag, i) => {
      const text = typeof tag === 'string' ? tag : tag.text;
      if (!dock.tags[i]) dock.add(text, typeof tag === 'string' ? TAG_TONE[text] : tag.tone);
    });
  }
  /** The angle marks and values appear corner by corner (for the angle question). */
  async function revealAngles() {
    if (inSet(canvas.visible.angleLabels)) return;
    setState('DEMONSTRATING');
    for (const i of CORNER_ORDER) {
      const v = canvas.visible;
      canvas.setVisible({ angleArcs: [...asList(v.angleArcs), i], angleLabels: [...asList(v.angleLabels), i], square: true });
      canvas.pulseAngle(i);
      audio.play('bloop');
      await pause(360);
    }
  }
  const asList = (value) => (value === true ? [0, 1, 2] : Array.isArray(value) ? value : []);
  const inSet = (value) => value === true || (Array.isArray(value) && value.length === 3);

  async function runScreen(screen) {
    current = screen;
    gameState.update({ learningScreen: screen.id });
    board.cancelCues();
    const keepDock = Boolean(dock) && (screen.kind === 'dualTags' || (screen.kind === 'classify' && screen.step === 'angles'));
    await clearOverlay({ keepDock });
    board.clearNarration();
    board.narrationEl.hidden = true;
    setFeedback('ready');
    await prepareTriangle(screen);
    const runner = runners[screen.kind];
    if (!runner) throw new Error(`Unknown learning screen kind: ${screen.kind}`);
    notify();
    await runner.call(runners, screen);
    await manualGate();
  }

  /* ---------- QA hooks (?qa=1 or DEBUG_MODE): read-only state and client-space targets ---------- */
  function installHooks() {
    const client = (point) => canvas.toClient(point[0], point[1]);
    window.__learning = {
      state: () => ({
        id: current?.id ?? null,
        kind: current?.kind ?? null,
        state,
        feedback: feedbackState,
        index,
        total: LEARNING_SCREENS.length,
        narration: board.narrationText,
        tone: board.narrationEl.dataset.tone ?? null,
        badges: [...board.overlayEl.querySelectorAll('.ws-badge')].map((b) => b.textContent),
        tags: [...board.overlayEl.querySelectorAll('.ws-dock .ws-tag')].map((b) => b.textContent),
        praise: [...board.overlayEl.querySelectorAll('.ws-praise')].map((b) => b.textContent),
        measured: canvas.measured,
        points: canvas.points,
        camera: canvas.camera,
        results: JSON.parse(JSON.stringify(results)),
      }),
      dragTarget(vertexIndex) {
        const goal = current?.goal;
        if (!goal) return null;
        const i = vertexIndex ?? current.hintVertex ?? 0;
        return { index: i, from: client(canvas.points[i]), to: client(canvas.solutionFor(goal, i)) };
      },
      /** A short move of corner i that does NOT meet the goal (to test the wrong-try path). */
      missTarget(vertexIndex) {
        const goal = current?.goal;
        if (!goal) return null;
        const i = vertexIndex ?? 0;
        const from = canvas.points[i];
        for (const [dx, dy] of [[-60, 0], [60, 0], [0, -50], [0, 50], [-40, -40], [40, 40], [-110, 30], [110, 30], [0, 90]]) {
          const to = [from[0] + dx, from[1] + dy];
          // judged where the drag would really settle: after the snap, as the canvas does it
          const landed = snapVertex(goal, i, to, canvas.points);
          const trial = canvas.points.map((p, k) => (k === i ? landed.point : p));
          if (!landed.snapped && !goalMet(goal, measure(trial, canvas.pxPerCm))) {
            return { index: i, from: client(from), to: client(to) };
          }
        }
        return null;
      },
      vertexClient: (i) => client(canvas.points[i]),
      sortTargets: () => live.sorter?.targets() ?? null,
      labelTargets: () => live.labels?.targets() ?? null,
      buttons: () => [...board.overlayEl.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { text: b.textContent.trim() || b.getAttribute('aria-label'), option: b.dataset.option ?? b.dataset.card ?? b.dataset.bin ?? b.dataset.tag ?? null, x: r.left + r.width / 2, y: r.top + r.height / 2, disabled: b.disabled, cls: b.className.baseVal ?? b.className }; }),
    };
  }

  return {
    get state() { return state; },
    get current() { return current; },
    get results() { return JSON.parse(JSON.stringify(results)); },
    async run(startId) {
      if (qa) installHooks();
      index = startId ? Math.max(0, LEARNING_SCREENS.findIndex((s) => s.id === startId)) : 0;
      while (index < LEARNING_SCREENS.length && !stopped) {
        const screen = LEARNING_SCREENS[index];
        setState('ENTERING');
        try {
          await runScreen(screen);
        } catch (error) {
          if (stopped) return false;
          if (pending === null && isAbortError(error)) return false;
          if (pending === null) console.error(`[learning] screen ${screen.id} failed; moving on:`, error);
        }
        if (pending !== null) {
          index = pending;
          pending = null;
          continue;
        }
        index += 1;
      }
      notify();
      return !stopped;
    },
    /* ---- Debug navigation (?debug=1): jump anywhere; Next and Back replay a screen from its start ---- */
    get index() { return index; },
    get screens() { return LEARNING_SCREENS; },
    onChange(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    setManual(on) {
      manual = Boolean(on);
      if (!manual) resolveNext?.();
    },
    get manual() { return manual; },
    jumpTo(target) {
      const i = typeof target === 'string' ? LEARNING_SCREENS.findIndex((s) => s.id === target) : target;
      if (i < 0 || i >= LEARNING_SCREENS.length || stopped) return;
      pending = i;
      board.cancelCues();
      board.stopVoice();
      canvas.setDrag({ enabled: false, goal: null });
      scope.cancel();
    },
    next() {
      if (resolveNext) { resolveNext(); return; }
      this.jumpTo(index + 1);
    },
    back() {
      this.jumpTo(Math.max(0, index - 1));
    },
    stop() {
      stopped = true;
      scope.cancel();
      board.cancelCues();
      canvas.setDrag({ enabled: false, goal: null });
      if (window.__learning) delete window.__learning;
    },
  };
}
