/**
 * Boot for the Triangle Workshop: the learning section of Bridge Builder on its own, on the game's engine
 * (the canal scene, the crane and its beaver operator, camera, audio and narration). Start → the hook
 * (a frame does not fit) → the lesson (js/learning/) → the operator back in his cab, with a replay button.
 */
import { DEBUG_MODE } from './config.js';
import { STAGE, CRANE_RIG, CRANE_LAYOUT, PLATFORM_LAYOUT, DECK_LAYOUT, PIER_LAYOUT } from './data/layout.js';
import { createGameState } from './core/game-state.js';
import { createGameLoop } from './core/game-loop.js';
import { preloadImages } from './core/asset-loader.js';
import { createAudioManager } from './core/audio-manager.js';
import { createVoiceManager } from './core/voice-manager.js';
import { createCameraController } from './core/camera-controller.js';
import { createScreenManager } from './core/screen-manager.js';
import { buildCraneDom, createCraneController } from './gameplay/crane-controller.js';
import { createClawController } from './gameplay/claw-controller.js';
import { createFeedbackController } from './gameplay/feedback-controller.js';
import { createEffects } from './gameplay/effects.js';
import { createYardController } from './gameplay/yard-controller.js';
import { createBridgeScenery } from './gameplay/bridge-scenery.js';
import { FRAME_IMAGES } from './gameplay/frame-shapes.js';
import { startWater } from './gameplay/water.js';
import { createBuilderCharacter, BUILDER_FRAME_SOURCES } from './gameplay/builder-character.js';
import { createTitleScreen, TITLE_IMAGES } from './screens/title-screen.js';
import { INTRO_IMAGES } from './learning/workshop-intro.js';
import { createSiteCrew, CREW_IMAGES } from './gameplay/site-crew.js';
import { createHookScreen } from './screens/hook-screen.js';
import { createLearningScreen } from './screens/learning-screen.js';
import { createLearningEndScreen } from './screens/learning-end-screen.js';
import { BOARD } from './learning/workshop-board.js';
import { WIDGET_IMAGES } from './learning/workshop-widgets.js';
import { LEARNING_SCREENS } from './learning/learning-content.js';

/**
 * ?dev=1: the developer panel at the foot of the stage, hidden from learners. The list opens any screen: Title, the
 * hook, any lesson screen (L01 ... SUMMARY) or the end. The page reloads and opens there after Play (sound needs that
 * first tap); inside the lesson its own screen list takes over (Back / Next, no auto-advance). `&lesson=L07` opens
 * straight on that screen after Play.
 */
const PARAMS = new URLSearchParams(location.search);
const DEV_MODE = PARAMS.get('dev') === '1';
function wireDevPanel({ els, gameState, screenManager }) {
  const panel = document.createElement('div');
  panel.className = 'dev-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Developer tools');
  const options = [
    '<option value="title">Title</option>',
    '<option value="hook">Hook</option>',
    ...LEARNING_SCREENS.map((screen) => `<option value="lesson:${screen.id}">${screen.id}${screen.kind ? ` (${screen.kind})` : ''}</option>`),
    '<option value="end">End</option>',
  ];
  panel.innerHTML = `<span class="dev-panel__tag">DEV</span><select class="dev-panel__select" aria-label="Open screen">${options.join('')}</select>`;
  const select = panel.querySelector('select');
  const lesson = PARAMS.get('lesson');
  const show = () => {
    const name = screenManager.currentName;
    panel.hidden = name === 'learning';                       // the lesson's own screen list is up there
    select.value = name === 'hook' ? 'hook' : name === 'end' ? 'end' : name === 'title' && lesson ? `lesson:${lesson}` : name === 'title' && PARAMS.get('start') ? PARAMS.get('start') : 'title';
  };
  gameState.subscribe(show);
  select.addEventListener('change', () => {
    const url = new URLSearchParams({ dev: '1' });
    if (select.value.startsWith('lesson:')) url.set('lesson', select.value.slice(7));
    else if (select.value !== 'title') url.set('start', select.value);
    location.search = url.toString();
  });
  els.hud.appendChild(panel);
  show();
}

/** Everything drawn before the first tap; the loader bar follows it. */
const CRITICAL_IMAGES = [
  PLATFORM_LAYOUT.src,
  PIER_LAYOUT.src,
  DECK_LAYOUT.left.src,
  DECK_LAYOUT.tile.src,
  DECK_LAYOUT.right.src,
  PIER_LAYOUT.srcFront,
  ...FRAME_IMAGES,
  CRANE_RIG.cabin.src,
  CRANE_RIG.cabin.frontSrc,
  CRANE_RIG.tower.mastSrc,
  CRANE_RIG.tower.baseSrc,
  CRANE_RIG.jibTile.src,
  CRANE_RIG.jibTip.src,
  CRANE_RIG.trolley.src,
  'assets/images/crane/jib-underside-v2.webp',
  'assets/images/crane/cable-tile-v2.webp',
  ...CRANE_RIG.claw.states.map((state) => state.src),
  ...BUILDER_FRAME_SOURCES,
  ...TITLE_IMAGES,
  'assets/images/fx/ripple-1.webp',
  'assets/images/fx/ripple-2.webp',
].map((src) => ({ key: src, src }));

/** The worktable the blueprint lies on (lossless): fetched while the title and the hook play, and only
 *  waited for, if it is still coming, when the lesson opens. Everything else in the lesson is SVG and CSS. */
const LESSON_IMAGES = [
  BOARD.backdrop, ...INTRO_IMAGES, ...WIDGET_IMAGES].map((src) => ({ key: src, src }));

function queryElements() {
  const byId = (id) => document.getElementById(id);
  return {
    viewport: byId('viewport'), stage: byId('stage'), world: byId('world'), shake: byId('shake'),
    water: byId('water'), bridge: byId('bridge'), placed: byId('placed'), crew: byId('crew'), platform: byId('platform'), crane: byId('crane'), fx: byId('fx'), workshop: byId('workshop'),
    hud: byId('hud'), overlays: byId('overlays'), mute: byId('mute'), loader: byId('loader'),
  };
}

function whenImageReady(image, timeoutMs = 12000) {
  if (!image || (image.complete && image.naturalWidth)) return Promise.resolve();
  return new Promise((resolve) => {
    setTimeout(resolve, timeoutMs);          // a stalled backdrop never holds the game (it shows when it lands)
    image.addEventListener('load', resolve, { once: true });
    image.addEventListener('error', () => { console.error('[assets] required asset failed to load:', image.currentSrc || image.src); resolve(); }, { once: true });
  });
}

function fitStage(stageEl) {
  const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
  stageEl.style.setProperty('--stage-scale', scale.toFixed(4));
}

function wireMuteButton(button, audio, voice) {
  const render = () => {
    button.classList.toggle('is-muted', audio.muted);
    button.setAttribute('aria-pressed', String(audio.muted));
    button.setAttribute('aria-label', audio.muted ? 'Unmute sound' : 'Mute sound');
  };
  button.addEventListener('click', (event) => {
    if (event.detail > 0) button.blur();
    audio.unlock();
    const muted = audio.toggleMuted();
    voice.setMuted(muted);
    if (!muted) audio.play('uiTap');
    render();
  });
  voice.setMuted(audio.muted);
  render();
}

async function boot() {
  const els = queryElements();
  fitStage(els.stage);
  window.addEventListener('resize', () => fitStage(els.stage));
  window.addEventListener('orientationchange', () => setTimeout(() => fitStage(els.stage), 300));

  const loaderFill = els.loader.querySelector('.loader__fill');
  const [{ missing }] = await Promise.all([
    preloadImages(CRITICAL_IMAGES, (progress) => { loaderFill.style.width = `${Math.round(progress * 100)}%`; }),
    whenImageReady(els.stage.querySelector('.backdrop img')),
  ]);
  if (missing.size) console.error('[assets] required assets failed to load:', [...missing]);
  // The site crew's sheets come first (the hook needs them right after Start), then the lesson's art.
  const hookImages = preloadImages(CREW_IMAGES.map((src) => ({ key: src, src }))).then(({ missing: lost }) => {
    if (lost.size) console.error('[assets] crew sprites failed to load:', [...lost]);
  });
  const lessonImages = hookImages.then(() => preloadImages(LESSON_IMAGES)).then(({ missing: lost }) => {
    if (lost.size) console.error('[assets] lesson assets failed to load:', [...lost]);
  });

  const craneDom = buildCraneDom(els.crane, els.platform);
  startWater({ waterLayer: els.water });

  const gameState = createGameState();
  const audio = createAudioManager();
  const voice = createVoiceManager({ audio });
  const loop = createGameLoop();
  const camera = createCameraController({ worldEl: els.world, shakeEl: els.shake });
  const fx = createEffects({ fxLayer: els.fx });
  const claw = createClawController({ clawEl: els.crane.querySelector('.claw') });
  const crane = createCraneController({ dom: craneDom, claw, gameState, audio });
  const triangles = createYardController({ platformEl: els.platform, placedLayerEl: els.placed });
  const bridge = createBridgeScenery({ bridgeEl: els.bridge });
  const builder = createBuilderCharacter({ hostEl: els.crane });
  // The crew stand on the road deck, behind the frames set at the slab's front edge (as in the game, where the
  // front truss passes in front of them): their layer sits inside the bridge.
  els.bridge.appendChild(els.crew);
  const crew = createSiteCrew({ layerEl: els.crew, fx, audio });
  gameState.subscribe((state) => builder.setGameState(state));
  const feedback = createFeedbackController({ overlaysEl: els.overlays, voice, builder });
  const screenManager = createScreenManager({ gameState, onError: (error) => console.error('[screen]', error) });
  crane.teleport(CRANE_LAYOUT.homeX);

  // ?dev=1: &lesson=L07 skips the hook (straight into the lesson); &start=hook / end open that screen after Play.
  const devStart = DEV_MODE ? (PARAMS.get('lesson') ? 'learning' : ['hook', 'end'].includes(PARAMS.get('start')) ? PARAMS.get('start') : null) : null;
  const context = { els, gameState, audio, voice, camera, fx, claw, crane, triangles, bridge, feedback, builder, crew, screenManager, startScreen: devStart ?? 'hook', learningNext: 'end' };
  screenManager.register('title', createTitleScreen(context));
  const hook = createHookScreen({ ...context, nextScreen: 'learning', sayFramesLine: true });
  screenManager.register('hook', { ...hook, async enter(payload) { await hookImages; return hook.enter(payload); } });
  const learning = createLearningScreen(context);
  screenManager.register('learning', { ...learning, async enter(payload) { await lessonImages; return learning.enter(payload); } });
  screenManager.register('end', createLearningEndScreen(context));

  loop.add(crane.update);
  loop.add(camera.update);
  loop.start();
  document.addEventListener('visibilitychange', () => {
    audio.setMusicPaused(document.hidden);
    if (document.hidden) { audio.stopAllLoops(); voice.stop(); }
  });
  wireMuteButton(els.mute, audio, voice);
  els.stage.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
  if (DEBUG_MODE) window.__bridgeGame = context;
  if (DEV_MODE) wireDevPanel(context);

  els.loader.classList.add('is-done');
  setTimeout(() => els.loader.remove(), 500);
  await screenManager.go('title');
}

boot().catch((error) => {
  console.error('[boot]', error);
  const text = document.querySelector('.loader__text');
  if (text) text.textContent = 'Something went wrong while loading the workshop. Please reload the page.';
});
