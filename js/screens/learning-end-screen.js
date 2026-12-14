import { createSequenceScope, wait, isAbortError } from '../core/motion.js';
import { LEARNING_COPY } from '../learning/learning-content.js';

/**
 * The standalone lesson's end, back on the site: the operator celebrates in his cab and says so. No way round
 * again (bug sheet L-02: one lesson, no "Learn again" loop); the saved place is cleared, so a later Play starts
 * fresh, and a page that embeds the lesson is told it is done (a `lessoncomplete` event, and a message to the
 * embedding page; nothing leaves the device).
 */
export function createLearningEndScreen({ audio, camera, builder, feedback, fx, progress = null }) {
  const scope = createSequenceScope();

  async function run() {
    const { signal } = scope;
    try {
      progress?.clear();
      builder.show();
      builder.cheer();
      fx.confetti(90);
      audio.play('celebration');
      await camera.reset(900, signal).catch(() => {});
      await wait(500, signal);
      const at = camera.project(builder.bubbleAnchor.x, builder.bubbleAnchor.y);
      await feedback.showBubble(LEARNING_COPY.done, { anchor: { x: at.x + 16, y: at.y } }).finished;
      window.dispatchEvent(new CustomEvent('lessoncomplete'));
      if (window.parent !== window) window.parent.postMessage({ type: 'lessoncomplete' }, '*');
    } catch (error) {
      if (!isAbortError(error)) console.error('[end]', error);
    }
  }

  return {
    async enter() { run(); },
    async exit() {
      scope.cancel();
      fx.clear();
      await feedback.hideBubble();
    },
  };
}
