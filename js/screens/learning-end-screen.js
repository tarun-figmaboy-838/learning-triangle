import { createSequenceScope, wait, playClassAnimation } from '../core/motion.js';

const REPLAY_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5a11 11 0 1 1-10.4 7.4" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/><path d="M3.2 5.6 5.6 13l7.2-2.6" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** After the workshop: the operator celebrates in his cab and the learner can run the lesson again. */
export function createLearningEndScreen({ els, audio, camera, builder, fx, screenManager }) {
  const scope = createSequenceScope();
  let button = null;

  function createReplayButton() {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'learning-replay';
    element.innerHTML = `${REPLAY_ICON}<span>Learn again</span>`;
    let pressed = false;
    element.addEventListener('click', () => {
      if (pressed) return;
      pressed = true;
      audio.unlock();
      audio.play('uiTap');
      screenManager.go('learning');
    });
    els.overlays.appendChild(element);
    playClassAnimation(element, 'is-entering', 600);
    element.focus({ preventScroll: true });
    return element;
  }

  return {
    async enter() {
      builder.show();
      builder.cheer();
      fx.confetti(90);
      audio.play('celebration');
      camera.reset(900, scope.signal).catch(() => {});
      await wait(600, scope.signal).catch(() => {});
      button = createReplayButton();
    },
    async exit() {
      scope.cancel();
      fx.clear();
      button?.remove();
      button = null;
    },
  };
}
