/**
 * Boot for the Triangle Workshop: the learning section of Bridge Builder on its own, on the game's engine
 * (the canal scene, the crane and its beaver operator, camera, audio and narration). Play → the opening on the site
 * (js/screens/intro-screen.js) → the lesson (js/learning/) → the operator back in his cab, celebrating. The same
 * lesson as the game's; a reload carries on at the screen the learner was on.
 */
import { DEBUG_MODE } from './config.js';
import { STAGE, CRANE_RIG, CRANE_LAYOUT, PLATFORM_LAYOUT, DECK_LAYOUT, PIER_LAYOUT } from './data/layout.js';
import { createGameState } from './core/game-state.js';
import { createGameLoop } from './core/game-loop.js';
import { preloadImages, canDecode } from './core/asset-loader.js';
import { wait } from './core/motion.js';
import { WATER_TEXTURE } from './data/water-texture.js';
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
import { createTitleScreen, titleArt, titleImages } from './screens/title-screen.js';
import { createSiteCrew, CREW_IMAGES } from './gameplay/site-crew.js';
import { createIntroScreen } from './screens/intro-screen.js';
import { createLearningScreen } from './screens/learning-screen.js';
import { createLearningEndScreen } from './screens/learning-end-screen.js';
import { BOARD } from './learning/workshop-board.js';
import { WIDGET_IMAGES } from './learning/workshop-widgets.js';
import { HUDDLE_IMAGES } from './learning/crew-huddle.js';
import { LEARNING_SCREENS } from './learning/learning-content.js';

/**
 * ?dev=1: the developer panel at the foot of the stage, hidden from learners. The list opens any screen: Title, the
 * opening, any lesson screen (L01 ... SUMMARY) or the end. The page reloads and opens there after Play (sound needs that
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
    '<option value="intro">Opening</option>',
    ...LEARNING_SCREENS.map((screen) => `<option value="lesson:${screen.id}">${screen.id}${screen.kind ? ` (${screen.kind})` : ''}</option>`),
    '<option value="end">End</option>',
  ];
  panel.innerHTML = `<span class="dev-panel__tag">DEV</span><select class="dev-panel__select" aria-label="Open screen">${options.join('')}</select>`;
  const select = panel.querySelector('select');
  const lesson = PARAMS.get('lesson');
  const show = () => {
    const name = screenManager.currentName;
    panel.hidden = name === 'learning';                       // the lesson's own screen list is up there
    select.value = name === 'intro' ? 'intro' : name === 'end' ? 'end' : name === 'title' && lesson ? `lesson:${lesson}` : name === 'title' && PARAMS.get('start') ? PARAMS.get('start') : 'title';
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

/**
 * The site under the title (bug sheet A-08): the title covers it all, so the loader waits for the title's own pictures
 * only and these come in behind it, while the learner looks at the title. Play waits for them only if a quick tap beat
 * them (the loader shows again then). On Fast 4G the title used to wait for all 9 MB of it.
 */
const SITE_IMAGES = [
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
  'assets/images/fx/ripple-1.webp',
  'assets/images/fx/ripple-2.webp',
].map((src) => ({ key: src, src }));

/** The worktable the blueprint lies on (lossless): fetched while the title and the opening play, and only
 *  waited for, if it is still coming, when the lesson opens. Everything else in the lesson is SVG and CSS. */
const LESSON_IMAGES = [...HUDDLE_IMAGES, BOARD.backdrop, ...WIDGET_IMAGES].map((src) => ({ key: src, src }));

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

/**
 * The frame never scrolls (bug sheet L-05). The viewport and the stage clip their content, but a browser still
 * scrolls a clipping box to bring a focused control into view (a review jump, a Tab press), and the stage then sat
 * 371 px up with its top cut off. Any such scroll is undone at once; CSS overflow: clip stops it where supported.
 */
function pinFrame(...frames) {
  for (const frame of frames) {
    frame.addEventListener('scroll', () => { if (frame.scrollTop || frame.scrollLeft) { frame.scrollTop = 0; frame.scrollLeft = 0; } }, { passive: true });
  }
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
  pinFrame(els.viewport, els.stage);
  window.addEventListener('resize', () => fitStage(els.stage));
  window.addEventListener('orientationchange', () => setTimeout(() => fitStage(els.stage), 300));

  const loaderFill = els.loader.querySelector('.loader__fill');
  const showProgress = (progress) => { loaderFill.style.width = `${Math.round(progress * 100)}%`; };
  // The title's backdrop painting comes as AVIF where the browser shows it (a third of the WebP's size).
  const avif = await canDecode(WATER_TEXTURE.avifProbe);
  const { missing } = await preloadImages(titleImages(avif).map((src) => ({ key: src, src })), showProgress);
  if (missing.size) console.error('[assets] required assets failed to load:', [...missing]);

  // Behind the title: the site, then the site crew's sheets (the opening needs them right after Play), then the lesson's art.
  let siteProgress = 0;
  let loaderBack = false;
  const siteImages = Promise.all([
    preloadImages(SITE_IMAGES, (progress) => { siteProgress = progress; if (loaderBack) showProgress(progress); }),
    whenImageReady(els.stage.querySelector('.backdrop img')),
  ]).then(([{ missing: lost }]) => {
    if (lost.size) console.error('[assets] site assets failed to load:', [...lost]);
  });
  const crewImages = siteImages.then(() => preloadImages(CREW_IMAGES.map((src) => ({ key: src, src })))).then(({ missing: lost }) => {
    if (lost.size) console.error('[assets] crew sprites failed to load:', [...lost]);
  });
  const lessonImages = crewImages.then(() => preloadImages(LESSON_IMAGES)).then(({ missing: lost }) => {
    if (lost.size) console.error('[assets] lesson assets failed to load:', [...lost]);
  });
  let siteIn = false;
  siteImages.then(() => {
    siteIn = true;
    if (!loaderBack) setTimeout(() => !loaderBack && els.loader.remove(), 500);   // after its fade
  });
  /** After Play: at once if the site is here, else the loader (bar on what is left) until it is. Never stuck: each
   *  picture that stalls is let go (see preloadImages), so this always ends. */
  async function whenSiteReady() {
    if (siteIn) return;
    loaderBack = true;
    showProgress(siteProgress);
    els.loader.classList.remove('is-done');
    await siteImages;
    els.loader.classList.add('is-done');
    await wait(400);
    els.loader.remove();
  }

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
  const triangles = createYardController({
    platformEl: els.platform,
    placedLayerEl: els.placed,
    // The pontoon rises out of the canal with bubbles and a splash; each frame lands on it with a plonk and a puff.
    onSurface() {
      audio.play('surface');
      [560, 800, 1000, 1200, 1400].forEach((x, i) => setTimeout(() => fx.splash(x, 1046), 260 + i * 60));
    },
    onLand(x, y) {
      audio.play('plonk');
      fx.puff(x - 46, y + 4, { drift: -18 });
      fx.puff(x + 46, y + 4, { drift: 18 });
    },
  });
  triangles.hidePlatform();             // under the water until a scene raises it (never there all at once)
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

  // ?lesson=L07 skips the opening (straight onto that screen); with ?dev=1, &start=intro / end open that screen after Play.
  const devStart = PARAMS.get('lesson') ? 'learning' : DEV_MODE && ['intro', 'end'].includes(PARAMS.get('start')) ? PARAMS.get('start') : null;
  // Every visit and every reload starts from the beginning (the title, the opening, the huddle). Places that earlier
  // builds saved on the device are cleared once, so nothing is resumed from them.
  try { localStorage.removeItem('bridge-builder.progress.v1'); } catch { /* storage locked: nothing was saved */ }
  /** Where Play goes: a review jump, else the opening. */
  const afterTitle = () => (devStart ? { name: devStart } : { name: 'intro' });
  const context = { els, gameState, audio, voice, camera, fx, claw, crane, triangles, bridge, feedback, builder, crew, screenManager, startScreen: afterTitle, learningNext: 'end', titleArtSrc: titleArt(avif), whenSiteReady };
  screenManager.register('title', createTitleScreen(context));
  const intro = createIntroScreen(context);
  screenManager.register('intro', { ...intro, async enter(payload) { await crewImages; return intro.enter(payload); } });
  const learning = createLearningScreen(context);
  screenManager.register('learning', { ...learning, async enter(payload) { await lessonImages; return learning.enter(payload); } });
  screenManager.register('end', createLearningEndScreen(context));

  loop.add(crane.update);
  loop.add(camera.update);
  loop.start();
  document.addEventListener('visibilitychange', () => {
    audio.setMusicPaused(document.hidden);
    voice.setPaused(document.hidden);          // the line holds and the lesson waits until the page is back (A-04)
    if (document.hidden) audio.stopAllLoops();
  });
  wireMuteButton(els.mute, audio, voice);
  els.stage.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
  if (DEBUG_MODE) window.__bridgeGame = context;
  if (DEV_MODE) wireDevPanel(context);

  els.loader.classList.add('is-done');
  await screenManager.go('title');
}

boot().catch((error) => {
  console.error('[boot]', error);
  const text = document.querySelector('.loader__text');
  if (text) text.textContent = 'Something went wrong while loading the workshop. Please reload the page.';
});
