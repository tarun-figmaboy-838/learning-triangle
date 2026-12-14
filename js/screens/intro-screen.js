import { createSequenceScope, wait, isAbortError } from '../core/motion.js';
import { LEARNING_COPY } from '../learning/learning-content.js';

/**
 * The opening (bug sheet L-01), on the live site before the lesson. The operator in his cab tells the job one line
 * at a time, each over what it is about, and moves on by himself once a line has been said and its moment played:
 *   I01 "We've got a bridge to build!"                    he cheers; the bridge's empty spots glow on the deck;
 *   I02 "We'll use these triangular frames to build it."  he points; the frames in the yard lift one by one.
 * Two lines only: the crew's huddle at the plan table asks the question next (js/learning/crew-huddle.js), then the
 * blueprint unrolls with "Let's take a closer look!" and L01 follows (js/screens/learning-screen.js). The camera stays on the whole site, so the cab, the bridge and the yard are all in
 * view and every bubble's tail ends on the operator. Replaces the old opening, where a frame was tried on the
 * bridge and fell into the canal.
 */
export function createIntroScreen({ camera, triangles, bridge, feedback, builder, crew, screenManager, nextScreen = 'learning' }) {
  const scope = createSequenceScope();

  /** One line from the cab: the bubble's tail on the operator, gone once it has been said. Stops if the screen is left. */
  async function say(text, signal) {
    const at = camera.project(builder.bubbleAnchor.x, builder.bubbleAnchor.y);
    const line = feedback.showBubble(text, { anchor: { x: at.x + 16, y: at.y } });
    await line.finished;
    if (signal.aborted) throw new DOMException('left', 'AbortError');   // (throwIfAborted is too new for older iPads)
    await wait(300, signal);
    await feedback.hideBubble();
    await wait(200, signal);
  }

  async function run() {
    const { signal } = scope;                 // this visit's: a later visit gets its own
    try {
      const [bridgeLine, framesLine] = LEARNING_COPY.intro;
      if (!triangles.pileItems().length) triangles.hidePlatform();   // the scene opens on the pontoon surfacing
      await camera.reset(600, signal).catch(() => {});
      builder.show();
      crew?.show();
      // The pontoon rises out of the canal, then the frames fall onto it one by one (as in the game).
      await triangles.enterPlatform?.();
      triangles.showIntroPile();
      await wait(700, signal);
      // I01: the job, over the bridge's empty spots.
      bridge.showDemoSpots?.();
      builder.cheer();
      await say(bridgeLine, signal);
      bridge.hideDemoSpots?.();
      // I02: what it is built from: the frames waiting in the yard.
      builder.point();
      const frames = triangles.focusPulseSequence(signal).catch(() => {});
      await say(framesLine, signal);
      await frames;
      if (screenManager.currentName === 'intro') screenManager.go(nextScreen);
    } catch (error) {
      if (!isAbortError(error)) console.error('[intro]', error);
    }
  }

  return {
    async enter() { run(); },
    async exit() {
      scope.cancel();
      bridge.hideDemoSpots?.();
      await feedback.hideBubble();
    },
  };
}
