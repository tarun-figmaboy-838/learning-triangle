/* Built by tools/build.py from js/ (entry js/main.js). Do not edit. */
(function () {
'use strict';
const __factories = new Map();
const __cache = new Map();
function __define(path, factory) { __factories.set(path, factory); }
function __require(path) {
if (!__cache.has(path)) {
const factory = __factories.get(path);
if (!factory) throw new Error('Module not bundled: ' + path);
__cache.set(path, factory());
}
return __cache.get(path);
}
__define('js/config.js', function () {
const DEBUG_MODE = false;
return { DEBUG_MODE };
});
__define('js/data/layout.js', function () {
const STAGE = Object.freeze({ width: 1920, height: 1080, centerX: 960, centerY: 540 });
const CRANE = 'assets/images/crane/';
const CRANE_RIG = Object.freeze({
tower: Object.freeze({ mastSrc: `${CRANE}tower-mast-v2.webp`, baseSrc: `${CRANE}tower-base-v2.webp` }),
jibTile: Object.freeze({ src: `${CRANE}jib-tile-v2.webp` }),
jibTip: Object.freeze({ src: `${CRANE}jib-tip-v2.webp` }),
trolley: Object.freeze({ src: `${CRANE}trolley-v2.webp`, width: 200, height: 98.4, top: -0.8 }),
cabin: Object.freeze({ src: `${CRANE}cabin-seatless.webp`, frontSrc: `${CRANE}cabin-front-v2.webp`, left: -12.1, top: 94, width: 300, height: 273 }),
cabinMount: Object.freeze({ left: 132, top: 92, width: 38, height: 42 }),
cabWindow: Object.freeze({ left: 23, top: 165.4, width: 170.7, height: 170.7 }),
cabBeacon: Object.freeze({ left: -6.3, top: 63.5, size: 90 }),
claw: Object.freeze({
states: Object.freeze([
Object.freeze({ id: 'open', src: `${CRANE}claw-open-v2.webp`, width: 169, height: 198 }),
Object.freeze({ id: 'half', src: `${CRANE}claw-half-v2.webp`, width: 126, height: 198 }),
Object.freeze({ id: 'closed', src: `${CRANE}claw-closed-v2.webp`, width: 92, height: 198 }),
]),
}),
});
const CRANE_LAYOUT = Object.freeze({
pivotY: 93.7,
minX: 330,
maxX: 1690,
homeX: 1660,
restY: 236,
maxY: 760,
maxSpeed: 500,
hoistSpeed: 460,
gripOffsetY: 176,
});
const PLATFORM_LAYOUT = Object.freeze({
src: 'assets/images/bridge/yard-platform-v2.webp',
deckLeft: 483,
deckRight: 1437,
baseY: 950,
pileXs: Object.freeze([561, 780, 951, 1149, 1355]),
pileScale: 0.72,
});
const BRIDGE_LAYOUT = Object.freeze({
deckY: 672,
spanLeft: 345,
spanRight: 1575,
spotXs: Object.freeze([690, 960, 1230]),
});
const DECK_LAYOUT = Object.freeze({
x1: 224, x2: 1696,
scale: 0.37,
art: Object.freeze({ top: 316, stand: 370, beamBottom: 478 }),
left: Object.freeze({ src: 'assets/images/bridge/deck-tile-v2.webp', width: 224, height: 162 }),
tile: Object.freeze({ src: 'assets/images/bridge/deck-tile-v2.webp', width: 224, height: 162 }),
right: Object.freeze({ src: 'assets/images/bridge/deck-tile-v2.webp', width: 224, height: 162 }),
});
const PIER_LAYOUT = Object.freeze({
src: 'assets/images/bridge/pier-v2.webp', srcFront: 'assets/images/bridge/pier-front.webp', artWidth: 276, artHeight: 450,
xs: Object.freeze([345, 960, 1575]), width: 92, topY: 712,
waterY: 761,
});
return { STAGE, CRANE_RIG, CRANE_LAYOUT, PLATFORM_LAYOUT, BRIDGE_LAYOUT, DECK_LAYOUT, PIER_LAYOUT };
});
__define('js/core/game-state.js', function () {
const INITIAL_STATE = Object.freeze({
screen: 'boot',
transition: null,
craneState: 'idle',
});
function createGameState() {
let state = { ...INITIAL_STATE };
const listeners = new Set();
return {
get() {
return state;
},
update(patch) {
const changed = Object.keys(patch).some((key) => state[key] !== patch[key]);
if (!changed) return state;
state = { ...state, ...patch };
for (const listener of listeners) listener(state, patch);
return state;
},
subscribe(listener) {
listeners.add(listener);
return () => listeners.delete(listener);
},
};
}
return { createGameState };
});
__define('js/core/game-loop.js', function () {
function createGameLoop() {
const subscribers = new Set();
let running = false;
let lastTime = 0;
function frame(now) {
if (!running) return;
const deltaSeconds = Math.min(0.05, (now - lastTime) / 1000 || 0);
lastTime = now;
for (const update of subscribers) update(deltaSeconds, now);
requestAnimationFrame(frame);
}
return {
start() {
if (running) return;
running = true;
lastTime = performance.now();
requestAnimationFrame(frame);
},
stop() {
running = false;
},
add(update) {
subscribers.add(update);
return () => subscribers.delete(update);
},
};
}
return { createGameLoop };
});
__define('js/core/asset-loader.js', function () {
function preloadImages(entries, onProgress, { timeoutMs = 9000 } = {}) {
const loaded = new Set();
const missing = new Set();
const late = new Set();
let finished = 0;
const tasks = entries.map(({ key, src, optional = false }) =>
new Promise((resolve) => {
let settled = false;
let tries = 0;
let timer = 0;
const done = (outcome) => {
if (settled) return;
settled = true;
clearTimeout(timer);
finished += 1;
({ ok: loaded, late, missing })[outcome].add(key);
if (outcome === 'missing' && !optional) console.error(`[assets] missing required asset: ${src}`);
onProgress?.(finished / entries.length, key, outcome !== 'missing');
resolve();
};
const attempt = () => {
tries += 1;
const image = new Image();
image.decoding = 'async';
image.onload = () => done('ok');
image.onerror = () => (tries < 2 ? attempt() : done('missing'));
clearTimeout(timer);
timer = setTimeout(() => (tries < 2 ? attempt() : done('late')), timeoutMs);
image.src = tries > 1 ? `${src}${src.includes('?') ? '&' : '?'}retry=1` : src;
};
attempt();
})
);
return Promise.all(tasks).then(() => ({ loaded, missing, late }));
}
return { preloadImages };
});
__define('js/core/audio-manager.js', function () {
const LOUD_GAP_SECONDS = 0.085;
const STORAGE_KEY = 'bridge-builder.muted';
function createNoiseBuffer(context, seconds) {
const length = Math.floor(context.sampleRate * seconds);
const buffer = context.createBuffer(1, length, context.sampleRate);
const data = buffer.getChannelData(0);
for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
return buffer;
}
function shapeGain(gainNode, t0, { attack, peak, hold, release }) {
const gain = gainNode.gain;
gain.cancelScheduledValues(t0);
gain.setValueAtTime(0.0001, t0);
gain.linearRampToValueAtTime(peak, t0 + attack);
gain.setValueAtTime(peak, t0 + attack + hold);
gain.exponentialRampToValueAtTime(0.0001, t0 + attack + hold + release);
}
function makeTone(context, out) {
return ({ type = 'sine', freq = 440, freqEnd, t0, duration = 0.2, gain = 0.2, attack = 0.005, release }) => {
const oscillator = context.createOscillator();
oscillator.type = type;
oscillator.frequency.setValueAtTime(freq, t0);
if (freqEnd) oscillator.frequency.exponentialRampToValueAtTime(freqEnd, t0 + duration);
const gainNode = context.createGain();
const releaseTime = release ?? duration * 0.6;
shapeGain(gainNode, t0, { attack, peak: gain, hold: Math.max(0, duration - attack - releaseTime), release: releaseTime });
oscillator.connect(gainNode).connect(out);
oscillator.start(t0);
oscillator.stop(t0 + duration + 0.1);
};
}
function makeNoise(context, out, buffer) {
return ({ t0, duration = 0.1, gain = 0.2, filter = 'lowpass', freq = 1200, freqEnd, q = 0.7, attack = 0.004, release }) => {
const source = context.createBufferSource();
source.buffer = buffer;
source.loop = true;
const biquad = context.createBiquadFilter();
biquad.type = filter;
biquad.frequency.setValueAtTime(freq, t0);
if (freqEnd) biquad.frequency.exponentialRampToValueAtTime(freqEnd, t0 + duration);
biquad.Q.value = q;
const gainNode = context.createGain();
const releaseTime = release ?? duration * 0.6;
shapeGain(gainNode, t0, { attack, peak: gain, hold: Math.max(0, duration - attack - releaseTime), release: releaseTime });
source.connect(biquad).connect(gainNode).connect(out);
source.start(t0);
source.stop(t0 + duration + 0.1);
};
}
const SOUNDS = {
uiTap: { minInterval: 0.04, play: ({ tone, t0 }) => tone({ t0, freq: 720, freqEnd: 960, duration: 0.06, gain: 0.08 }) },
bloop: { minInterval: 0.25, play: ({ tone, t0 }) => tone({ t0, type: 'sine', freq: 420, freqEnd: 760, duration: 0.12, gain: 0.07, release: 0.08 }) },
boing: {
minInterval: 0.3,
play: ({ tone, t0 }) => {
tone({ t0, type: 'sine', freq: 240, freqEnd: 520, duration: 0.09, gain: 0.08 });
tone({ t0: t0 + 0.09, type: 'sine', freq: 520, freqEnd: 300, duration: 0.22, gain: 0.06, release: 0.18 });
},
},
wahwah: {
minInterval: 1,
play: ({ tone, t0 }) => {
[[0, 311, 294], [0.28, 294, 277], [0.56, 277, 220]].forEach(([at, f0, f1], i) => {
tone({ t0: t0 + at, type: 'sawtooth', freq: f0, freqEnd: f1, duration: i === 2 ? 0.6 : 0.24, gain: 0.03, release: i === 2 ? 0.35 : 0.08 });
tone({ t0: t0 + at, type: 'triangle', freq: f0 / 2, freqEnd: f1 / 2, duration: i === 2 ? 0.6 : 0.24, gain: 0.04, release: i === 2 ? 0.35 : 0.08 });
});
},
},
tada: {
minInterval: 1,
play: ({ tone, t0 }) => {
tone({ t0, type: 'triangle', freq: 784, duration: 0.1, gain: 0.06 });
tone({ t0: t0 + 0.11, type: 'triangle', freq: 1047, duration: 0.32, gain: 0.07, release: 0.25 });
tone({ t0: t0 + 0.11, type: 'sine', freq: 1568, duration: 0.3, gain: 0.025, release: 0.25 });
},
},
panelRise: {
minInterval: 0.5,
play: ({ tone, noise, t0 }) => {
tone({ t0, type: 'sawtooth', freq: 70, freqEnd: 120, duration: 0.8, gain: 0.04, release: 0.3 });
noise({ t0, duration: 0.8, gain: 0.03, filter: 'lowpass', freq: 500, release: 0.3 });
noise({ t0: t0 + 0.82, duration: 0.04, gain: 0.16, filter: 'bandpass', freq: 1800, q: 2 });
},
},
drawLine: { minInterval: 0.2, play: ({ noise, t0 }) => noise({ t0, duration: 0.42, gain: 0.07, filter: 'bandpass', freq: 1800, freqEnd: 2600, q: 1.2, attack: 0.03, release: 0.25 }) },
measure: {
minInterval: 0.15,
play: ({ tone, noise, t0 }) => {
noise({ t0, duration: 0.03, gain: 0.14, filter: 'bandpass', freq: 3200, q: 2 });
tone({ t0: t0 + 0.02, type: 'sine', freq: 880, freqEnd: 1180, duration: 0.14, gain: 0.07, release: 0.1 });
},
},
vertexPick: { minInterval: 0.15, play: ({ tone, t0 }) => tone({ t0, type: 'sine', freq: 520, freqEnd: 700, duration: 0.08, gain: 0.06 }) },
snapEqual: {
minInterval: 0.2,
play: ({ tone, noise, t0 }) => {
noise({ t0, duration: 0.025, gain: 0.14, filter: 'bandpass', freq: 2400, q: 2 });
tone({ t0, type: 'triangle', freq: 660, duration: 0.07, gain: 0.07 });
tone({ t0: t0 + 0.08, type: 'triangle', freq: 880, duration: 0.12, gain: 0.07, release: 0.1 });
},
},
snapRight: {
minInterval: 0.2,
play: ({ tone, noise, t0 }) => {
noise({ t0, duration: 0.035, gain: 0.2, filter: 'bandpass', freq: 1900, q: 2 });
tone({ t0, type: 'square', freq: 440, freqEnd: 330, duration: 0.06, gain: 0.05 });
tone({ t0: t0 + 0.05, type: 'sine', freq: 1320, duration: 0.3, gain: 0.06, release: 0.26 });
},
},
softNo: {
minInterval: 0.4,
play: ({ tone, t0 }) => {
tone({ t0, type: 'sine', freq: 392, freqEnd: 370, duration: 0.14, gain: 0.07 });
tone({ t0: t0 + 0.16, type: 'sine', freq: 330, freqEnd: 311, duration: 0.2, gain: 0.07, release: 0.15 });
},
},
badge: {
minInterval: 0.3,
play: ({ tone, t0 }) => {
tone({ t0, type: 'sine', freq: 880, duration: 0.18, gain: 0.07 });
tone({ t0: t0 + 0.12, type: 'sine', freq: 1319, duration: 0.42, gain: 0.07, release: 0.35 });
tone({ t0: t0 + 0.12, type: 'triangle', freq: 1760, duration: 0.3, gain: 0.02, release: 0.25 });
},
},
winchUp: {
minInterval: 0.25,
play: ({ tone, noise, t0 }) => {
tone({ t0, type: 'sawtooth', freq: 95, freqEnd: 150, duration: 0.42, gain: 0.035, release: 0.2 });
for (let i = 0; i < 4; i += 1) noise({ t0: t0 + i * 0.09, duration: 0.02, gain: 0.05, filter: 'highpass', freq: 3800 });
},
},
winchDown: {
minInterval: 0.25,
play: ({ tone, noise, t0 }) => {
tone({ t0, type: 'sawtooth', freq: 150, freqEnd: 92, duration: 0.42, gain: 0.032, release: 0.2 });
for (let i = 0; i < 4; i += 1) noise({ t0: t0 + i * 0.1, duration: 0.02, gain: 0.045, filter: 'highpass', freq: 3400 });
},
},
clawOpen: {
minInterval: 0.12,
play: ({ tone, noise, t0 }) => {
tone({ t0, type: 'sawtooth', freq: 230, freqEnd: 410, duration: 0.16, gain: 0.05 });
noise({ t0, duration: 0.12, gain: 0.05, filter: 'highpass', freq: 2600 });
},
},
clawClose: {
minInterval: 0.12,
play: ({ tone, noise, t0 }) => {
tone({ t0, type: 'sawtooth', freq: 410, freqEnd: 210, duration: 0.16, gain: 0.05 });
noise({ t0: t0 + 0.14, duration: 0.035, gain: 0.16, filter: 'bandpass', freq: 1900, q: 2 });
},
},
pickup: {
loud: true,
minInterval: 0.2,
play: ({ tone, noise, t0 }) => {
tone({ t0, type: 'sine', freq: 120, freqEnd: 78, duration: 0.2, gain: 0.3 });
noise({ t0, duration: 0.08, gain: 0.16, freq: 650 });
},
},
placement: {
loud: true,
minInterval: 0.2,
play: ({ tone, noise, t0 }) => {
noise({ t0, duration: 0.05, gain: 0.2, filter: 'bandpass', freq: 2400, q: 1.5 });
tone({ t0, type: 'square', freq: 320, freqEnd: 240, duration: 0.12, gain: 0.08 });
tone({ t0: t0 + 0.03, type: 'sine', freq: 1250, duration: 0.45, gain: 0.06, release: 0.4 });
},
},
bolt: {
minInterval: 0.06,
play: ({ tone, noise, t0 }) => {
tone({ t0, type: 'square', freq: 1700, duration: 0.03, gain: 0.05 });
noise({ t0, duration: 0.03, gain: 0.1, filter: 'highpass', freq: 4200 });
},
},
weld: {
minInterval: 0.2,
play: ({ tone, noise, t0, options }) => {
const duration = options?.duration ?? 1;
const sputter = Boolean(options?.sputter);
if (!sputter) noise({ t0, duration, gain: 0.045, filter: 'highpass', freq: 3600, attack: 0.03, release: 0.12 });
tone({ t0, type: 'sawtooth', freq: 100, duration: Math.min(duration, 0.5), gain: 0.012, release: 0.2 });
for (let t = 0; t < duration; t += (sputter ? 0.12 : 0.04) + Math.random() * 0.05) {
noise({ t0: t0 + t, duration: 0.015 + Math.random() * 0.025, gain: 0.05 + Math.random() * 0.09, filter: 'bandpass', freq: 2400 + Math.random() * 3600, q: 1.1, release: 0.01 });
}
},
},
clank: {
minInterval: 0.08,
play: ({ tone, noise, t0, options }) => {
const pitch = [880, 990, 1110][(options?.variant ?? 0) % 3];
noise({ t0, duration: 0.04, gain: 0.32, filter: 'bandpass', freq: 2600, q: 1.4 });
tone({ t0, type: 'square', freq: pitch, freqEnd: pitch * 0.94, duration: 0.18, gain: 0.07, release: 0.16 });
tone({ t0, type: 'sine', freq: pitch * 2.7, duration: 0.22, gain: 0.04, release: 0.2 });
tone({ t0, type: 'sine', freq: 140, freqEnd: 80, duration: 0.09, gain: 0.22 });
},
},
ding: {
minInterval: 0.3,
play: ({ tone, t0 }) => {
tone({ t0, type: 'sine', freq: 1760, duration: 0.55, gain: 0.12, release: 0.5 });
tone({ t0, type: 'sine', freq: 2637, duration: 0.3, gain: 0.04, release: 0.28 });
},
},
correct: {
loud: true,
minInterval: 0.5,
play: ({ tone, t0 }) => {
[523, 659, 784, 1046].forEach((freq, index) => tone({ t0: t0 + index * 0.09, type: 'sine', freq, duration: 0.34, gain: 0.14, release: 0.28 }));
},
},
incorrect: {
loud: true,
minInterval: 0.5,
play: ({ tone, t0 }) => {
tone({ t0, type: 'triangle', freq: 330, freqEnd: 300, duration: 0.26, gain: 0.16 });
tone({ t0: t0 + 0.26, type: 'triangle', freq: 262, freqEnd: 236, duration: 0.36, gain: 0.16 });
},
},
celebration: {
loud: true,
minInterval: 1,
play: ({ tone, t0 }) => {
const notes = [[523, 0], [659, 0.14], [784, 0.28], [1046, 0.42]];
notes.forEach(([freq, offset]) => tone({ t0: t0 + offset, type: 'triangle', freq, duration: 0.3, gain: 0.14, release: 0.22 }));
[523, 659, 784, 1046].forEach((freq) => tone({ t0: t0 + 0.62, type: 'sine', freq, duration: 1.1, gain: 0.06, release: 0.9 }));
},
},
whoosh: {
minInterval: 0.2,
play: ({ noise, t0 }) => noise({ t0, duration: 0.38, gain: 0.2, filter: 'bandpass', freq: 500, freqEnd: 2600, q: 0.9, release: 0.2 }),
},
pencil: {
minInterval: 0.05,
play: ({ noise, t0, options }) => {
const seconds = Math.max(0.12, Math.min(1.4, options?.seconds ?? 0.4));
const grains = Math.max(2, Math.round(seconds / 0.07));
for (let i = 0; i < grains; i += 1) {
noise({ t0: t0 + (i * seconds) / grains, duration: 0.09, gain: 0.03 + Math.random() * 0.025, filter: 'bandpass', freq: 2800 + Math.random() * 900, q: 1.1, attack: 0.01, release: 0.06 });
}
},
},
tapeOut: {
minInterval: 0.3,
play: ({ tone, noise, t0, options }) => {
const seconds = Math.max(0.3, Math.min(1.6, options?.seconds ?? 1));
tone({ t0, type: 'sawtooth', freq: 150, freqEnd: 230, duration: seconds, gain: 0.018, release: 0.2 });
const clicks = Math.round(seconds / 0.045);
for (let i = 0; i < clicks; i += 1) {
const at = t0 + seconds * Math.pow(i / clicks, 1.4);
noise({ t0: at, duration: 0.018, gain: 0.05 * (1 - (i / clicks) * 0.5), filter: 'bandpass', freq: 3400, q: 2.2, attack: 0.002, release: 0.012 });
}
},
},
tapeLock: {
minInterval: 0.1,
play: ({ tone, noise, t0 }) => {
noise({ t0, duration: 0.025, gain: 0.2, filter: 'bandpass', freq: 2500, q: 2.5 });
tone({ t0, type: 'square', freq: 1150, freqEnd: 900, duration: 0.03, gain: 0.03 });
},
},
tapeIn: {
minInterval: 0.3,
play: ({ noise, tone, t0 }) => {
noise({ t0, duration: 0.34, gain: 0.07, filter: 'bandpass', freq: 1200, freqEnd: 3200, q: 1.4, release: 0.1 });
noise({ t0: t0 + 0.36, duration: 0.03, gain: 0.22, filter: 'bandpass', freq: 1900, q: 2 });
tone({ t0: t0 + 0.36, type: 'sine', freq: 180, freqEnd: 90, duration: 0.08, gain: 0.12 });
},
},
protractorSlide: {
minInterval: 0.3,
play: ({ noise, t0 }) => noise({ t0, duration: 0.5, gain: 0.05, filter: 'lowpass', freq: 1100, freqEnd: 700, attack: 0.05, release: 0.25 }),
},
protractorSweep: {
minInterval: 0.3,
play: ({ tone, noise, t0, options }) => {
const seconds = Math.max(0.3, Math.min(1.6, options?.seconds ?? 1));
tone({ t0, type: 'sine', freq: 520, freqEnd: 880, duration: seconds, gain: 0.025, attack: 0.05, release: 0.2 });
for (let i = 0; i < Math.round(seconds / 0.09); i += 1) noise({ t0: t0 + i * 0.09, duration: 0.012, gain: 0.03, filter: 'highpass', freq: 4500 });
},
},
paperUnfold: {
minInterval: 1,
play: ({ noise, tone, t0 }) => {
for (let i = 0; i < 9; i += 1) noise({ t0: t0 + i * 0.1, duration: 0.12, gain: 0.05 + Math.random() * 0.04, filter: 'bandpass', freq: 1300 + Math.random() * 1600, q: 0.8, release: 0.08 });
noise({ t0: t0 + 1, duration: 0.16, gain: 0.1, filter: 'lowpass', freq: 600, release: 0.12 });
tone({ t0: t0 + 1, type: 'sine', freq: 110, freqEnd: 70, duration: 0.12, gain: 0.08 });
},
},
paperRoll: {
minInterval: 1,
play: ({ noise, t0 }) => {
noise({ t0, duration: 0.85, gain: 0.08, filter: 'bandpass', freq: 2600, freqEnd: 700, q: 0.7, attack: 0.05, release: 0.3 });
noise({ t0: t0 + 0.86, duration: 0.1, gain: 0.1, filter: 'lowpass', freq: 500 });
},
},
stamp: {
minInterval: 0.12,
play: ({ tone, noise, t0 }) => {
tone({ t0, type: 'sine', freq: 170, freqEnd: 72, duration: 0.12, gain: 0.2 });
noise({ t0, duration: 0.06, gain: 0.12, filter: 'lowpass', freq: 1000 });
},
},
pop: {
minInterval: 0.08,
play: ({ tone, noise, t0 }) => {
noise({ t0, duration: 0.07, gain: 0.16, filter: 'bandpass', freq: 1800, freqEnd: 900, q: 0.8, release: 0.06 });
tone({ t0: t0 + 0.01, type: 'sine', freq: 620, freqEnd: 1500, duration: 0.11, gain: 0.08, release: 0.08 });
},
},
sparkle: {
minInterval: 0.2,
play: ({ tone, t0 }) => {
[2093, 2637, 3136, 4186].forEach((freq, i) => tone({ t0: t0 + i * 0.06, type: 'sine', freq, duration: 0.16, gain: 0.035, release: 0.14 }));
},
},
fanfare: {
loud: true,
minInterval: 1.5,
play: ({ tone, t0 }) => {
[[392, 0, 0.12], [523, 0.12, 0.12], [659, 0.24, 0.12], [784, 0.36, 0.5]].forEach(([freq, at, d]) => {
tone({ t0: t0 + at, type: 'square', freq, duration: d, gain: 0.05, release: d * 0.6 });
tone({ t0: t0 + at, type: 'triangle', freq: freq * 2, duration: d, gain: 0.05, release: d * 0.6 });
});
[523, 659, 784, 1046].forEach((freq) => tone({ t0: t0 + 0.36, type: 'sine', freq, duration: 1.0, gain: 0.05, release: 0.8 }));
},
},
playStart: {
loud: true,
minInterval: 1,
play: ({ tone, noise, t0 }) => {
noise({ t0, duration: 0.05, gain: 0.1, filter: 'bandpass', freq: 2400, freqEnd: 1300, q: 0.9, release: 0.04 });
[[523, 0], [659, 0.07], [784, 0.14], [1046, 0.21]].forEach(([freq, at], i) => {
const last = i === 3;
tone({ t0: t0 + at, type: 'triangle', freq, duration: last ? 0.42 : 0.1, gain: 0.075, release: last ? 0.36 : 0.07 });
tone({ t0: t0 + at, type: 'sine', freq: freq * 2, duration: last ? 0.36 : 0.08, gain: 0.03, release: last ? 0.3 : 0.06 });
});
[2093, 2637, 3136].forEach((freq, i) => tone({ t0: t0 + 0.3 + i * 0.05, type: 'sine', freq, duration: 0.18, gain: 0.03, release: 0.15 }));
},
},
chime: {
loud: true,
minInterval: 0.4,
play: ({ tone, t0 }) => {
tone({ t0, type: 'sine', freq: 1318, duration: 0.7, gain: 0.08, release: 0.6 });
tone({ t0: t0 + 0.09, type: 'sine', freq: 1975, duration: 0.8, gain: 0.06, release: 0.7 });
},
},
};
const LOOPS = {
craneMotor: {
start({ context, out, options }) {
const heavy = Boolean(options?.heavy);
const master = context.createGain();
master.gain.setValueAtTime(0.0001, context.currentTime);
master.gain.linearRampToValueAtTime(heavy ? 0.055 : 0.045, context.currentTime + 0.12);
const filter = context.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.value = heavy ? 320 : 420;
filter.connect(master).connect(out);
const oscillators = [heavy ? 52 : 64, heavy ? 79 : 97].map((freq) => {
const oscillator = context.createOscillator();
oscillator.type = 'sawtooth';
oscillator.frequency.value = freq;
oscillator.connect(filter);
oscillator.start();
return oscillator;
});
const wobble = context.createOscillator();
wobble.frequency.value = heavy ? 6 : 9;
const wobbleGain = context.createGain();
wobbleGain.gain.value = 0.012;
wobble.connect(wobbleGain).connect(master.gain);
wobble.start();
return {
stop() {
const now = context.currentTime;
master.gain.cancelScheduledValues(now);
master.gain.setTargetAtTime(0.0001, now, 0.05);
setTimeout(() => {
oscillators.forEach((oscillator) => oscillator.stop());
wobble.stop();
}, 300);
},
};
},
},
winch: {
start({ context, out }) {
const master = context.createGain();
master.gain.setValueAtTime(0.0001, context.currentTime);
master.gain.linearRampToValueAtTime(0.03, context.currentTime + 0.08);
const filter = context.createBiquadFilter();
filter.type = 'bandpass';
filter.frequency.value = 700;
filter.Q.value = 1.4;
filter.connect(master).connect(out);
const oscillator = context.createOscillator();
oscillator.type = 'sawtooth';
oscillator.frequency.value = 118;
oscillator.connect(filter);
oscillator.start();
const flutter = context.createOscillator();
flutter.frequency.value = 22;
const flutterGain = context.createGain();
flutterGain.gain.value = 0.008;
flutter.connect(flutterGain).connect(master.gain);
flutter.start();
return {
stop() {
const now = context.currentTime;
master.gain.cancelScheduledValues(now);
master.gain.setTargetAtTime(0.0001, now, 0.04);
setTimeout(() => { oscillator.stop(); flutter.stop(); }, 250);
},
};
},
},
};
const BPM = 104;
const EIGHTH = 60 / BPM / 2;
const CHORDS = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65], [60, 64, 67], [59, 62, 67], [57, 60, 65], [59, 62, 67]];
const BASS = [36, 43, 45, 41, 36, 43, 41, 43];
const MELODY = [
[0, 76, 1], [1, 79, 1], [2, 81, 1], [3, 79, 1],
[4, 74, 2], [6, 79, 1], [7, 76, 1],
[8, 76, 1], [9, 81, 1], [10, 79, 1], [11, 76, 1],
[12, 74, 1], [13, 72, 2],
[16, 79, 1], [17, 81, 1], [18, 84, 1], [19, 81, 1],
[20, 79, 1], [21, 76, 1], [22, 74, 2],
[24, 72, 1], [25, 74, 1], [26, 76, 1], [27, 79, 1],
[28, 74, 2], [30, 79, 0.5], [30.5, 76, 0.5], [31, 74, 1],
];
const MELODY_BY_STEP = new Map(MELODY.map(([beat, note, length]) => [Math.round(beat * 2), [note, length]]));
const midiHz = (note) => 440 * Math.pow(2, (note - 69) / 12);
function createMusic(context, out, noiseBuffer) {
const bus = context.createGain();
bus.gain.value = 0;
bus.connect(out);
let timer = 0;
let mode = 'site';
let ambience = null;
let nextTime = 0;
let step = 0;
function envelope(t0, peak, decay) {
const gain = context.createGain();
gain.gain.setValueAtTime(0.0001, t0);
gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.006);
gain.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
gain.connect(bus);
return gain;
}
function osc(type, freq, t0, length, destination) {
const node = context.createOscillator();
node.type = type;
node.frequency.setValueAtTime(freq, t0);
node.connect(destination);
node.start(t0);
node.stop(t0 + length + 0.05);
return node;
}
function mallet(note, t0, length, peak) {
const decay = Math.min(1.1, 0.35 + length * EIGHTH);
osc('sine', midiHz(note), t0, decay, envelope(t0, peak, decay));
osc('sine', midiHz(note) * 4, t0, 0.09, envelope(t0, peak * 0.22, 0.09));
}
function pluck(note, t0, peak) {
const filter = context.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.value = 2200;
filter.connect(envelope(t0, peak, 0.22));
osc('triangle', midiHz(note), t0, 0.22, filter);
}
function bass(note, t0, peak) {
const decay = EIGHTH * 1.8;
osc('triangle', midiHz(note), t0, decay, envelope(t0, peak, decay));
osc('sine', midiHz(note), t0, decay, envelope(t0, peak * 0.8, decay));
osc('triangle', midiHz(note) * 2, t0, decay, envelope(t0, peak * 0.5, decay));
}
function kick(t0, peak) {
const node = osc('sine', 120, t0, 0.16, envelope(t0, peak, 0.16));
node.frequency.exponentialRampToValueAtTime(48, t0 + 0.14);
}
function shaker(t0, peak) {
const source = context.createBufferSource();
source.buffer = noiseBuffer;
const filter = context.createBiquadFilter();
filter.type = 'highpass';
filter.frequency.value = 6500;
source.connect(filter).connect(envelope(t0, peak, 0.05));
source.start(t0, Math.random() * 1.2);
source.stop(t0 + 0.07);
}
function scheduleStep(index, t0) {
const inBar = index % 8;
const bar = Math.floor(index / 8);
const soft = mode === 'workshop';
if (inBar === 0 || inBar === 4) {
if (!soft) kick(t0, 0.12);
bass(BASS[bar] + (inBar === 4 ? 7 : 0), t0, soft ? 0.06 : 0.1);
}
if (index % 2 === 1) CHORDS[bar].forEach((note) => pluck(note, t0, soft ? 0.028 : 0.04));
if (!soft) shaker(t0, index % 2 ? 0.035 : 0.022);
const melody = MELODY_BY_STEP.get(index);
if (melody) mallet(melody[0], t0, melody[1] * 2, soft ? 0.08 : 0.12);
}
function startAmbience() {
if (ambience) return;
const source = context.createBufferSource();
source.buffer = noiseBuffer;
source.loop = true;
const filter = context.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.value = 380;
const gain = context.createGain();
gain.gain.value = 0.0001;
gain.gain.setTargetAtTime(0.05, context.currentTime, 1.2);
source.connect(filter).connect(gain).connect(bus);
source.start();
ambience = { source, gain };
}
function stopAmbience() {
if (!ambience) return;
const { source, gain } = ambience;
ambience = null;
gain.gain.setTargetAtTime(0.0001, context.currentTime, 0.4);
source.stop(context.currentTime + 2);
}
function tick() {
const now = context.currentTime;
if (nextTime < now - 0.1) nextTime = now + 0.05;
while (nextTime < now + 0.2) {
scheduleStep(step, nextTime);
nextTime += EIGHTH;
step = (step + 1) % 64;
}
}
return {
start() {
if (timer) return;
const now = context.currentTime;
nextTime = now + 0.08;
step = 0;
bus.gain.cancelScheduledValues(now);
bus.gain.setValueAtTime(0.0001, now);
bus.gain.exponentialRampToValueAtTime(1, now + 1.6);
tick();
timer = setInterval(tick, 50);
if (mode === 'workshop') startAmbience();
},
stop() {
if (!timer) return;
clearInterval(timer);
timer = 0;
stopAmbience();
const now = context.currentTime;
bus.gain.cancelScheduledValues(now);
bus.gain.setTargetAtTime(0.0001, now, 0.25);
},
duck(on) {
if (!timer) return;
bus.gain.setTargetAtTime(on ? 0.55 : 1, context.currentTime, 0.12);
},
get playing() {
return Boolean(timer);
},
setMode(next) {
mode = next === 'workshop' ? 'workshop' : 'site';
if (mode === 'workshop' && timer) startAmbience();
else stopAmbience();
},
};
}
function readStoredMute() {
try {
return localStorage.getItem(STORAGE_KEY) === '1';
} catch {
return false;
}
}
function createAudioManager() {
let context = null;
let master = null;
let noiseBuffer = null;
let muted = readStoredMute();
let ducked = false;
let lastLoudAt = 0;
const lastPlayed = new Map();
const activeLoops = new Map();
let music = null;
let musicWanted = false;
let musicPaused = false;
let musicMode = 'site';
function syncMusic() {
if (!context) return;
if (!music) { music = createMusic(context, master, noiseBuffer); music.setMode(musicMode); }
const shouldPlay = musicWanted && !musicPaused && context.state === 'running';
if (shouldPlay && !music.playing) music.start();
else if (!shouldPlay && music.playing) music.stop();
}
function ensureContext() {
if (context) return context;
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
if (!AudioContextClass) return null;
context = new AudioContextClass();
master = context.createGain();
master.gain.value = muted ? 0 : 1;
master.connect(context.destination);
noiseBuffer = createNoiseBuffer(context, 1.5);
return context;
}
function isReady() {
const ctx = ensureContext();
return Boolean(ctx && ctx.state === 'running');
}
function applyMasterGain() {
if (!master) return;
const target = muted ? 0 : ducked ? 0.42 : 1;
master.gain.setTargetAtTime(target, context.currentTime, 0.06);
}
return {
unlock() {
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
const ctx = ensureContext();
if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
},
play(name, options) {
const definition = SOUNDS[name];
if (!definition) {
console.warn(`[audio] unknown sound: ${name}`);
return;
}
if (!isReady()) return;
const now = context.currentTime;
if (now - (lastPlayed.get(name) ?? -1) < (definition.minInterval ?? 0.05)) return;
let t0 = now + 0.005;
if (definition.loud) {
if (t0 - lastLoudAt < LOUD_GAP_SECONDS) t0 = lastLoudAt + LOUD_GAP_SECONDS;
lastLoudAt = t0;
}
lastPlayed.set(name, now);
const pitch = options?.pitch ?? 1;
const baseTone = makeTone(context, master);
const tone = pitch === 1 ? baseTone : (args) => baseTone({ ...args, freq: args.freq * pitch, ...(args.freqEnd ? { freqEnd: args.freqEnd * pitch } : {}) });
definition.play({ t0, options, tone, noise: makeNoise(context, master, noiseBuffer) });
},
startLoop(name, options) {
if (activeLoops.has(name) || !LOOPS[name] || !isReady()) return;
activeLoops.set(name, LOOPS[name].start({ context, out: master, buffer: noiseBuffer, options }));
},
stopLoop(name) {
const handle = activeLoops.get(name);
if (!handle) return;
activeLoops.delete(name);
handle.stop();
},
stopAllLoops() {
for (const name of [...activeLoops.keys()]) this.stopLoop(name);
},
get muted() {
return muted;
},
setMuted(value) {
muted = Boolean(value);
applyMasterGain();
try {
localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
} catch {
}
},
duck(on) {
ducked = Boolean(on);
applyMasterGain();
music?.duck(ducked);
},
startMusic() {
musicWanted = true;
const ctx = ensureContext();
if (!ctx) return;
if (ctx.state === 'running') syncMusic();
else ctx.resume().then(syncMusic).catch(() => {});
},
stopMusic() {
musicWanted = false;
syncMusic();
},
setMusicMode(mode) {
musicMode = mode;
music?.setMode(mode);
},
setMusicPaused(paused) {
musicPaused = Boolean(paused);
syncMusic();
},
toggleMuted() {
this.setMuted(!muted);
return muted;
},
};
}
return { createAudioManager };
});
__define('js/data/vo-lines.js', function () {
const VO_LINES = {
"I have all these triangular frames, but I can't remember which ones go where!": { id: "vo001", file: "vo001.mp3", ogg: "vo001.ogg", seconds: 5.57, speaker: "builder" },
"We must identify them! But to do that we need to learn about triangles first.": { id: "vo021", file: "vo021.m4a", ogg: "vo021.ogg", seconds: 6.08, speaker: "builder" },
"This is a triangle.": { id: "vo022", file: "vo022.m4a", ogg: "vo022.ogg", seconds: 2.24, speaker: "builder" },
"A closed shape with 3 straight sides is called a triangle.": { id: "vo023", file: "vo023.m4a", ogg: "vo023.ogg", seconds: 4.96, speaker: "builder" },
"Triangles can be of different types. Let's explore them!": { id: "vo024", file: "vo024.m4a", ogg: "vo024.ogg", seconds: 3.92, speaker: "builder" },
"Let's measure the sides of this triangle.": { id: "vo025", file: "vo025.m4a", ogg: "vo025.ogg", seconds: 3.08, speaker: "builder" },
"What do you notice about the sides?": { id: "vo026", file: "vo026.m4a", ogg: "vo026.ogg", seconds: 2.56, speaker: "builder" },
"A triangle with all three sides different is called a scalene triangle.": { id: "vo027", file: "vo027.m4a", ogg: "vo027.ogg", seconds: 5.12, speaker: "builder" },
"What if two sides were equal?": { id: "vo028", file: "vo028.m4a", ogg: "vo028.ogg", seconds: 2.4, speaker: "builder" },
"Drag any vertex to make two sides equal.": { id: "vo065", file: "vo065.m4a", ogg: "vo065.ogg", seconds: 3.76, speaker: "builder" },
"A triangle with two equal sides is called an isosceles triangle.": { id: "vo029", file: "vo029.m4a", ogg: "vo029.ogg", seconds: 4.84, speaker: "builder" },
"Can you make all three sides equal?": { id: "vo030", file: "vo030.m4a", ogg: "vo030.ogg", seconds: 2.88, speaker: "builder" },
"Drag a vertex until the three lengths match.": { id: "vo066", file: "vo066.m4a", ogg: "vo066.ogg", seconds: 3.13, speaker: "builder" },
"Sort the triangles.": { id: "vo032", file: "vo032.m4a", ogg: "vo032.ogg", seconds: 1.77, speaker: "builder" },
"Great job! You sorted all the triangles.": { id: "vo033", file: "vo033.m4a", ogg: "vo033.ogg", seconds: 2.93, speaker: "builder" },
"A triangle with all three sides equal is called an equilateral triangle.": { id: "vo031", file: "vo031.m4a", ogg: "vo031.ogg", seconds: 6.28, speaker: "builder" },
"Make this triangle isosceles.": { id: "vo034", file: "vo034.m4a", ogg: "vo034.ogg", seconds: 2.75, speaker: "builder" },
"Great! This triangle is isosceles.": { id: "vo035", file: "vo035.m4a", ogg: "vo035.ogg", seconds: 3.6, speaker: "builder" },
"Now let's measure the angles.": { id: "vo036", file: "vo036.m4a", ogg: "vo036.ogg", seconds: 3.4, speaker: "builder" },
"What do you notice about the angles?": { id: "vo037", file: "vo037.m4a", ogg: "vo037.ogg", seconds: 2.89, speaker: "builder" },
"All three angles are less than 90°. So they are acute angles.": { id: "vo038", file: "vo038.m4a", ogg: "vo038.ogg", seconds: 7.07, speaker: "builder" },
"A triangle which has 3 acute angles is called an acute angled triangle.": { id: "vo039", file: "vo039.m4a", ogg: "vo039.ogg", seconds: 6.89, speaker: "builder" },
"Can you make one angle exactly 90°?": { id: "vo040", file: "vo040.m4a", ogg: "vo040.ogg", seconds: 4.47, speaker: "builder" },
"Drag a vertex; angles change live.": { id: "vo067", file: "vo067.m4a", ogg: "vo067.ogg", seconds: 4.09, speaker: "builder" },
"A triangle with one angle equal to 90° is called a right angled triangle.": { id: "vo041", file: "vo041.m4a", ogg: "vo041.ogg", seconds: 6.56, speaker: "builder" },
"What if one of the angles was obtuse?": { id: "vo042", file: "vo042.m4a", ogg: "vo042.ogg", seconds: 3.27, speaker: "builder" },
"Drag any vertex to make any angle obtuse.": { id: "vo068", file: "vo068.m4a", ogg: "vo068.ogg", seconds: 3.94, speaker: "builder" },
"A triangle with one angle greater than 90° is called an obtuse-angled triangle.": { id: "vo043", file: "vo043.m4a", ogg: "vo043.ogg", seconds: 6.85, speaker: "builder" },
"Which of these are acute-angled triangles?": { id: "vo044", file: "vo044.m4a", ogg: "vo044.ogg", seconds: 3.95, speaker: "builder" },
"Correct! Both A and D have only acute angles.": { id: "vo045", file: "vo045.m4a", ogg: "vo045.ogg", seconds: 4.85, speaker: "builder" },
"Make this triangle right-angled.": { id: "vo046", file: "vo046.m4a", ogg: "vo046.ogg", seconds: 3.0, speaker: "builder" },
"Drag any vertex to create one 90° angle.": { id: "vo069", file: "vo069.m4a", ogg: "vo069.ogg", seconds: 4.91, speaker: "builder" },
"A triangle with one 90° angle is right-angled.": { id: "vo047", file: "vo047.m4a", ogg: "vo047.ogg", seconds: 4.63, speaker: "builder" },
"What type of triangle is this by its sides?": { id: "vo048", file: "vo048.m4a", ogg: "vo048.ogg", seconds: 4.14, speaker: "builder" },
"What type is this triangle by its angles?": { id: "vo049", file: "vo049.m4a", ogg: "vo049.ogg", seconds: 3.78, speaker: "builder" },
"This triangle is both isosceles and right angled.": { id: "vo050", file: "vo050.m4a", ogg: "vo050.ogg", seconds: 4.8, speaker: "builder" },
"So a triangle can be classified by both its sides and its angles.": { id: "vo051", file: "vo051.m4a", ogg: "vo051.ogg", seconds: 6.41, speaker: "builder" },
"Classify the triangle.": { id: "vo052", file: "vo052.m4a", ogg: "vo052.ogg", seconds: 2.02, speaker: "builder" },
"Correct! This triangle is scalene and obtuse-angled.": { id: "vo053", file: "vo053.m4a", ogg: "vo053.ogg", seconds: 5.3, speaker: "builder" },
"Make a right-angled isosceles triangle.": { id: "vo054", file: "vo054.m4a", ogg: "vo054.ogg", seconds: 3.2, speaker: "builder" },
"Satisfy both conditions in one shape.": { id: "vo070", file: "vo070.m4a", ogg: "vo070.ogg", seconds: 3.31, speaker: "builder" },
"You can classify triangles by sides and angles!": { id: "vo055", file: "vo055.m4a", ogg: "vo055.ogg", seconds: 3.99, speaker: "builder" },
"Scalene. All sides are different.": { id: "vo057", file: "vo057.m4a", ogg: "vo057.ogg", seconds: 3.56, speaker: "builder" },
"Isosceles. Two sides are equal.": { id: "vo058", file: "vo058.m4a", ogg: "vo058.ogg", seconds: 3.3, speaker: "builder" },
"Equilateral. All three sides are equal.": { id: "vo059", file: "vo059.m4a", ogg: "vo059.ogg", seconds: 4.23, speaker: "builder" },
"Acute-angled. All angles are less than 90°.": { id: "vo060", file: "vo060.m4a", ogg: "vo060.ogg", seconds: 4.97, speaker: "builder" },
"Right-angled. One angle is 90°.": { id: "vo061", file: "vo061.m4a", ogg: "vo061.ogg", seconds: 4.27, speaker: "builder" },
"Obtuse-angled. One angle is greater than 90°.": { id: "vo062", file: "vo062.m4a", ogg: "vo062.ogg", seconds: 5.92, speaker: "builder" },
"Let's summarise what we learned.": { id: "vo056", file: "vo056.m4a", ogg: "vo056.ogg", seconds: 2.49, speaker: "builder" },
"A triangle can be classified by both its sides and its angles.": { id: "vo063", file: "vo063.m4a", ogg: "vo063.ogg", seconds: 5.25, speaker: "builder" },
"Let's explore triangles!": { id: "vo071", file: "vo071.m4a", ogg: "vo071.ogg", seconds: 2.53, speaker: "builder" },
"You're ready!": { id: "vo064", file: "vo064.m4a", ogg: "vo064.ogg", seconds: 1.38, speaker: "builder" },
"That's correct! All three sides are different.": { id: "vo072", file: "vo072.m4a", ogg: "vo072.ogg", seconds: 3.75, speaker: "builder" },
"Not quite. Look at the three lengths again.": { id: "vo073", file: "vo073.m4a", ogg: "vo073.ogg", seconds: 3.86, speaker: "builder" },
"A triangle with three unequal sides is called a scalene triangle.": { id: "vo074", file: "vo074.m4a", ogg: "vo074.ogg", seconds: 5.08, speaker: "builder" },
"What if two sides of this triangle were equal?": { id: "vo075", file: "vo075.m4a", ogg: "vo075.ogg", seconds: 3.63, speaker: "builder" },
"Great job! Now two sides are equal.": { id: "vo076", file: "vo076.m4a", ogg: "vo076.ogg", seconds: 4.22, speaker: "builder" },
"Now two sides are equal.": { id: "vo077", file: "vo077.m4a", ogg: "vo077.ogg", seconds: 2.18, speaker: "builder" },
"A triangle with exactly two equal sides is called an isosceles triangle.": { id: "vo078", file: "vo078.m4a", ogg: "vo078.ogg", seconds: 6.39, speaker: "builder" },
"What if all three sides of the triangle were equal?": { id: "vo079", file: "vo079.m4a", ogg: "vo079.ogg", seconds: 3.97, speaker: "builder" },
"Let's find out.": { id: "vo080", file: "vo080.m4a", ogg: "vo080.ogg", seconds: 1.68, speaker: "builder" },
"Drag a vertex to make all three sides equal.": { id: "vo081", file: "vo081.m4a", ogg: "vo081.ogg", seconds: 4.33, speaker: "builder" },
"Amazing work! All three sides are equal.": { id: "vo082", file: "vo082.m4a", ogg: "vo082.ogg", seconds: 3.89, speaker: "builder" },
"Now all three sides are equal.": { id: "vo083", file: "vo083.m4a", ogg: "vo083.ogg", seconds: 3.15, speaker: "builder" },
"Based on the lengths of its sides, a triangle can be scalene, isosceles or equilateral.": { id: "vo084", file: "vo084.m4a", ogg: "vo084.ogg", seconds: 6.56, speaker: "builder" },
"Drag any vertex to make this an isosceles triangle.": { id: "vo085", file: "vo085.m4a", ogg: "vo085.ogg", seconds: 4.43, speaker: "builder" },
"We learnt about the types of triangles based on their sides.": { id: "vo086", file: "vo086.m4a", ogg: "vo086.ogg", seconds: 4.31, speaker: "builder" },
"But what about their angles?": { id: "vo087", file: "vo087.m4a", ogg: "vo087.ogg", seconds: 1.93, speaker: "builder" },
"Let's measure them.": { id: "vo088", file: "vo088.m4a", ogg: "vo088.ogg", seconds: 1.61, speaker: "builder" },
"That's correct!": { id: "vo089", file: "vo089.m4a", ogg: "vo089.ogg", seconds: 1.63, speaker: "builder" },
"Not quite. Compare each angle with 90°.": { id: "vo090", file: "vo090.m4a", ogg: "vo090.ogg", seconds: 4.28, speaker: "builder" },
"A triangle which has 3 acute angles is called an acute-angled triangle.": { id: "vo039", file: "vo039.m4a", ogg: "vo039.ogg", seconds: 6.89, speaker: "builder" },
"Great job! You made a 90° angle.": { id: "vo091", file: "vo091.m4a", ogg: "vo091.ogg", seconds: 3.7, speaker: "builder" },
"Now one angle is 90°.": { id: "vo092", file: "vo092.m4a", ogg: "vo092.ogg", seconds: 3.27, speaker: "builder" },
"A triangle with one angle equal to 90° is called a right-angled triangle.": { id: "vo041", file: "vo041.m4a", ogg: "vo041.ogg", seconds: 6.56, speaker: "builder" },
"Great job! That angle is greater than 90°.": { id: "vo093", file: "vo093.m4a", ogg: "vo093.ogg", seconds: 4.67, speaker: "builder" },
"Now one angle is greater than 90°.": { id: "vo094", file: "vo094.m4a", ogg: "vo094.ogg", seconds: 3.89, speaker: "builder" },
"Based on its angles, a triangle can be acute-angled, right-angled or obtuse-angled.": { id: "vo095", file: "vo095.m4a", ogg: "vo095.ogg", seconds: 8.15, speaker: "builder" },
"Correct! These two have only acute angles.": { id: "vo096", file: "vo096.m4a", ogg: "vo096.ogg", seconds: 3.57, speaker: "builder" },
"Not quite. An acute-angled triangle has all three angles less than 90°.": { id: "vo097", file: "vo097.m4a", ogg: "vo097.ogg", seconds: 7.09, speaker: "builder" },
"Drag any vertex to make this a right-angled triangle.": { id: "vo098", file: "vo098.m4a", ogg: "vo098.ogg", seconds: 5.39, speaker: "builder" },
"That's correct! A triangle with one 90° angle is a right-angled triangle.": { id: "vo099", file: "vo099.m4a", ogg: "vo099.ogg", seconds: 5.86, speaker: "builder" },
"That's correct! Two sides are equal.": { id: "vo100", file: "vo100.m4a", ogg: "vo100.ogg", seconds: 3.83, speaker: "builder" },
"That's correct! One angle is 90°.": { id: "vo101", file: "vo101.m4a", ogg: "vo101.ogg", seconds: 4.48, speaker: "builder" },
"This triangle is both isosceles and right-angled.": { id: "vo050", file: "vo050.m4a", ogg: "vo050.ogg", seconds: 4.8, speaker: "builder" },
"Label each triangle by its sides and its angles.": { id: "vo102", file: "vo102.m4a", ogg: "vo102.ogg", seconds: 4.35, speaker: "builder" },
"Not quite. Check its sides and angles again.": { id: "vo103", file: "vo103.m4a", ogg: "vo103.ogg", seconds: 4.15, speaker: "builder" },
"Bridges are built from triangle frames.": { id: "vo104", file: "vo104.m4a", ogg: "vo104.ogg", seconds: 3.57, speaker: "builder" },
"Now you know them all. Let's build the bridge!": { id: "vo105", file: "vo105.m4a", ogg: "vo105.ogg", seconds: 3.94, speaker: "builder" },
"Not quite. Try again.": { id: "vo106", file: "vo106.m4a", ogg: "vo106.ogg", seconds: 2.31, speaker: "builder" },
"Let me show you.": { id: "vo107", file: "vo107.m4a", ogg: "vo107.ogg", seconds: 1.26, speaker: "builder" },
"That's correct! These two have only acute angles.": { id: "vo096", file: "vo096.m4a", ogg: "vo096.ogg", seconds: 4.43, speaker: "builder" },
"The plan is ready. Now let's build the bridge!": { id: "vo108", file: "vo108.m4a", ogg: "vo108.ogg", seconds: 4.14, speaker: "builder" },
"I moved this vertex until two sides had the same length.": { id: "vo109", file: "vo109.m4a", ogg: "vo109.ogg", seconds: 3.89, speaker: "builder" },
"I moved this vertex until all three sides had the same length.": { id: "vo110", file: "vo110.m4a", ogg: "vo110.ogg", seconds: 5.66, speaker: "builder" },
"Two equal sides make it isosceles.": { id: "vo111", file: "vo111.m4a", ogg: "vo111.ogg", seconds: 3.39, speaker: "builder" },
"I moved this vertex until one corner became a square corner.": { id: "vo112", file: "vo112.m4a", ogg: "vo112.ogg", seconds: 4.54, speaker: "builder" },
"I moved this vertex until one corner opened wider than 90°.": { id: "vo113", file: "vo113.m4a", ogg: "vo113.ogg", seconds: 5.57, speaker: "builder" },
"One 90° angle makes it right-angled.": { id: "vo114", file: "vo114.m4a", ogg: "vo114.ogg", seconds: 3.64, speaker: "builder" },
};
return { VO_LINES };
});
__define('js/core/voice-manager.js', function () {
const { VO_LINES } = __require('js/data/vo-lines.js');
const VO_DIR = 'assets/audio/vo/';
const SILENT_CLIP = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
const WORDS_PER_SECOND = 2.6;
const PREFERRED_SPEECH_LANGS = ['en-IN', 'en-GB', 'en-US', 'en'];
function normalize(text) {
return String(text ?? '').replace(/\s+/g, ' ').trim();
}
function estimateSeconds(text) {
const words = normalize(text).split(' ').filter(Boolean).length;
return Math.max(1.1, 0.35 + words / WORDS_PER_SECOND);
}
function clamp(value, min, max) {
return Math.min(max, Math.max(min, value));
}
function createVoiceManager({ audio }) {
const params = new URLSearchParams(location.search);
const disabledByQuery = params.get('vo') === '0';
const rate = clamp(parseFloat(params.get('vorate')) || 1, 0.5, 4);
let element = null;
try {
element = new Audio();
element.preload = 'auto';
} catch {
element = null;
}
const clipsEnabled = Boolean(element) && !disabledByQuery && Object.keys(VO_LINES).length > 0;
const speechEnabled = params.get('speech') === '1' && !disabledByQuery && typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
const blobUrls = new Map();
let token = 0;
let unlocked = false;
let muted = false;
let prefetchStarted = false;
let settleCurrent = null;
const useOgg = Boolean(element) && element.canPlayType('audio/ogg; codecs="opus"') !== '';
const fileFor = (clip) => (useOgg && clip.ogg ? clip.ogg : clip.file);
const clipFor = (text) => VO_LINES[normalize(text)] ?? null;
const sourceFor = (clip) => blobUrls.get(fileFor(clip)) ?? VO_DIR + fileFor(clip);
const MALE_VOICE_NAMES = ['rishi', 'aman', 'ravi', 'prabhat', 'hemant', 'kumar', 'daniel', 'arthur', 'oliver', 'aaron', 'alex', 'fred', 'guy', 'ryan', 'thomas'];
const FEMALE_VOICE_NAMES = ['tara', 'veena', 'isha', 'lekha', 'heera', 'neerja', 'kalpana', 'swara', 'samantha', 'karen', 'moira', 'tessa', 'fiona', 'victoria', 'kate', 'serena', 'susan', 'zira', 'aria', 'jenny', 'female'];
const nameHas = (voice, names) => names.some((n) => voice.name?.toLowerCase().includes(n));
function pickSpeechVoice() {
const voices = speechSynthesis.getVoices();
for (const lang of PREFERRED_SPEECH_LANGS) {
const inLang = voices.filter((voice) => voice.lang?.toLowerCase().replace('_', '-').startsWith(lang.toLowerCase()));
const male = inLang.find((voice) => nameHas(voice, MALE_VOICE_NAMES)) ?? inLang.find((voice) => !nameHas(voice, FEMALE_VOICE_NAMES));
if (male) return male;
}
for (const lang of PREFERRED_SPEECH_LANGS) {
const match = voices.find((voice) => voice.lang?.toLowerCase().replace('_', '-').startsWith(lang.toLowerCase()));
if (match) return match;
}
return voices[0] ?? null;
}
function playClip(clip, myToken, onStart = () => {}) {
return new Promise((resolve) => {
let started = false;
let settled = false;
let watchdog = 0;
const finish = (spoke) => {
if (settled) return;
settled = true;
clearTimeout(watchdog);
onStart();
if (myToken === token) {
element.onplaying = element.onended = element.onerror = null;
audio.duck(false);
settleCurrent = null;
}
resolve(spoke);
};
settleCurrent = () => finish(started);
element.onplaying = () => {
if (myToken !== token) return;
started = true;
onStart();
audio.duck(true);
};
element.onended = () => myToken === token && finish(true);
element.onerror = () => myToken === token && finish(started);
watchdog = setTimeout(() => finish(started), (clip.seconds / rate) * 1000 + 900);
try {
element.src = sourceFor(clip);
element.playbackRate = rate;
element.muted = muted;
const playing = element.play();
playing?.catch(() => myToken === token && finish(false));
} catch {
finish(false);
}
});
}
function speakWithDevice(text, speaker, myToken) {
return new Promise((resolve) => {
const utterance = new SpeechSynthesisUtterance(normalize(text));
const chosenVoice = pickSpeechVoice();
if (chosenVoice) utterance.voice = chosenVoice;
utterance.rate = 0.95 * rate;
utterance.pitch = speaker === 'builder' ? 0.9 : 1.05;
let settled = false;
let watchdog = 0;
const finish = () => {
if (settled) return;
settled = true;
clearTimeout(watchdog);
if (myToken === token) {
audio.duck(false);
settleCurrent = null;
}
resolve(true);
};
settleCurrent = finish;
utterance.onend = finish;
utterance.onerror = finish;
watchdog = setTimeout(finish, (estimateSeconds(text) / rate) * 1000 + 1500);
audio.duck(true);
try {
speechSynthesis.cancel();
speechSynthesis.speak(utterance);
} catch {
finish();
}
});
}
return {
unlock() {
if (!clipsEnabled || unlocked) return;
unlocked = true;
try {
element.muted = true;
element.src = SILENT_CLIP;
const playing = element.play();
const settle = () => {
if (token === 0) element.pause();
element.muted = muted;
};
if (playing?.then) playing.then(settle, () => { element.muted = muted; unlocked = false; });
else settle();
} catch {
unlocked = false;
}
},
say(text, { speaker = 'narrator' } = {}) {
this.stop();
const myToken = ++token;
const clip = clipFor(text);
if (clipsEnabled && clip && !muted) {
let markStarted;
const started = new Promise((resolve) => { markStarted = resolve; });
return { seconds: clip.seconds / rate, spoke: true, clipId: clip.id, rate, started, finished: playClip(clip, myToken, markStarted).then(() => undefined) };
}
if (speechEnabled && !muted) {
return { seconds: estimateSeconds(text) / rate, spoke: true, rate, started: Promise.resolve(), finished: speakWithDevice(text, speaker, myToken).then(() => undefined) };
}
const seconds = estimateSeconds(text) / rate;
return { seconds, spoke: false, rate, started: Promise.resolve(), finished: new Promise((resolve) => setTimeout(resolve, seconds * 1000)) };
},
stop() {
const interrupted = settleCurrent;
settleCurrent = null;
token += 1;
if (element) {
element.onplaying = element.onended = element.onerror = null;
try {
element.pause();
} catch {
}
}
if (speechEnabled) {
try {
speechSynthesis.cancel();
} catch {
}
}
audio.duck(false);
interrupted?.();
},
setMuted(value) {
muted = Boolean(value);
if (element) element.muted = muted;
if (muted) this.stop();
},
prefetch() {
if (!clipsEnabled || prefetchStarted || location.protocol === 'file:' || typeof fetch !== 'function') return;
prefetchStarted = true;
const files = [...new Set(Object.values(VO_LINES).map(fileFor))];
(async () => {
for (const file of files) {
try {
const response = await fetch(VO_DIR + file);
if (response.ok) blobUrls.set(file, URL.createObjectURL(await response.blob()));
} catch {
}
}
})();
},
};
}
return { createVoiceManager };
});
__define('js/core/motion.js', function () {
function cubicBezier(x1, y1, x2, y2) {
const bez = (t, a, b) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
const slope = (t, a, b) => 3 * a * (1 - t) * (1 - t) + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t;
return (x) => {
if (x <= 0 || x >= 1) return Math.min(1, Math.max(0, x));
let t = x;
for (let i = 0; i < 6; i += 1) {
const d = slope(t, x1, x2);
if (Math.abs(d) < 1e-6) break;
t -= (bez(t, x1, x2) - x) / d;
}
return bez(Math.min(1, Math.max(0, t)), y1, y2);
};
}
const easings = Object.freeze({
linear: (t) => t,
outCubic: (t) => 1 - Math.pow(1 - t, 3),
inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
mechanical: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
travel: cubicBezier(0.45, 0, 0.18, 1),
});
let reducedMotionQuery = null;
function prefersReducedMotion() {
if (typeof window === 'undefined' || !window.matchMedia) return false;
reducedMotionQuery ??= window.matchMedia('(prefers-reduced-motion: reduce)');
return reducedMotionQuery.matches;
}
function abortError() {
const error = new Error('Sequence cancelled');
error.name = 'AbortError';
return error;
}
function isAbortError(error) {
return error?.name === 'AbortError';
}
function wait(ms, signal) {
return new Promise((resolve, reject) => {
if (signal?.aborted) {
reject(abortError());
return;
}
const onAbort = () => {
clearTimeout(timer);
reject(abortError());
};
const timer = setTimeout(() => {
signal?.removeEventListener('abort', onAbort);
resolve();
}, Math.max(0, ms));
signal?.addEventListener('abort', onAbort, { once: true });
});
}
function tween({ from = 0, to = 1, duration = 300, ease = easings.outCubic, onUpdate, signal }) {
return new Promise((resolve, reject) => {
if (signal?.aborted) {
reject(abortError());
return;
}
const start = performance.now();
let frame = 0;
const onAbort = () => {
cancelAnimationFrame(frame);
reject(abortError());
};
signal?.addEventListener('abort', onAbort, { once: true });
const step = (now) => {
const progress = duration <= 0 ? 1 : Math.min(1, (now - start) / duration);
onUpdate?.(from + (to - from) * ease(progress), progress);
if (progress < 1) {
frame = requestAnimationFrame(step);
} else {
signal?.removeEventListener('abort', onAbort);
resolve();
}
};
frame = requestAnimationFrame(step);
});
}
function createSequenceScope() {
let controller = new AbortController();
return {
get signal() {
return controller.signal;
},
cancel() {
controller.abort();
controller = new AbortController();
},
};
}
function playClassAnimation(element, className, fallbackMs = 1200) {
return new Promise((resolve) => {
let done = false;
const finish = () => {
if (done) return;
done = true;
element.removeEventListener('animationend', onEnd);
element.classList.remove(className);
resolve();
};
const onEnd = (event) => {
if (event.target === element) finish();
};
element.addEventListener('animationend', onEnd);
element.classList.remove(className);
void element.offsetWidth;
element.classList.add(className);
setTimeout(finish, fallbackMs);
});
}
return { easings, prefersReducedMotion, isAbortError, wait, tween, createSequenceScope, playClassAnimation };
});
__define('js/core/camera-controller.js', function () {
const { STAGE } = __require('js/data/layout.js');
const { prefersReducedMotion, wait } = __require('js/core/motion.js');
const STANDARD_SHOT = Object.freeze({ x: STAGE.centerX, y: STAGE.centerY, scale: 1 });
const SETTLE_FACTOR = 3.2;
const REST_EPSILON = 0.02;
function smoothDamp(current, target, velocity, smoothTime, dt) {
const omega = 2 / smoothTime;
const x = omega * dt;
const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
const change = current - target;
const temp = (velocity + omega * change) * dt;
return [target + (change + temp) * decay, (velocity - omega * temp) * decay];
}
function createCameraController({ worldEl, shakeEl }) {
const view = { x: STANDARD_SHOT.x, y: STANDARD_SHOT.y, logScale: 0 };
const velocity = { x: 0, y: 0, logScale: 0 };
let target = { x: STANDARD_SHOT.x, y: STANDARD_SHOT.y, logScale: 0 };
let smoothTime = 0.2;
let atRest = true;
let movingUntil = 0;
let lastTransform = '';
function clampTranslation(x, y, scale) {
if (scale <= 1) return { tx: STAGE.centerX - STAGE.centerX * scale, ty: STAGE.centerY - STAGE.centerY * scale };
const tx = STAGE.centerX - x * scale;
const ty = STAGE.centerY - y * scale;
return {
tx: Math.min(0, Math.max(STAGE.width - STAGE.width * scale, tx)),
ty: Math.min(0, Math.max(STAGE.height - STAGE.height * scale, ty)),
};
}
function render() {
const scale = Math.exp(view.logScale);
const { tx, ty } = clampTranslation(view.x, view.y, scale);
const transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(5)})`;
if (transform === lastTransform) return;
lastTransform = transform;
worldEl.style.transform = transform;
}
function setMoving(moving) {
if (atRest === !moving) return;
atRest = !moving;
worldEl.classList.toggle('is-moving', moving);
}
function snap() {
Object.assign(view, target);
velocity.x = velocity.y = velocity.logScale = 0;
setMoving(false);
render();
}
function update(dt) {
if (atRest || dt <= 0) return;
for (const key of ['x', 'y', 'logScale']) {
[view[key], velocity[key]] = smoothDamp(view[key], target[key], velocity[key], smoothTime, dt);
}
const remaining = Math.abs(view.x - target.x) + Math.abs(view.y - target.y) + Math.abs(view.logScale - target.logScale) * 400;
const speed = Math.abs(velocity.x) + Math.abs(velocity.y) + Math.abs(velocity.logScale) * 400;
if (remaining < REST_EPSILON && speed < REST_EPSILON * 10) snap();
else render();
}
async function focus({ x = STAGE.centerX, y = STAGE.centerY, scale = 1, pull = 1, duration = 640, signal } = {}) {
const reduced = prefersReducedMotion();
target = {
x: STAGE.centerX + (x - STAGE.centerX) * pull,
y: STAGE.centerY + (y - STAGE.centerY) * pull,
logScale: Math.log(reduced ? 1 : Math.max(0.5, scale)),
};
if (reduced || duration <= 0) {
snap();
return;
}
smoothTime = Math.max(0.06, duration / 1000 / SETTLE_FACTOR);
movingUntil = performance.now() + duration;
setMoving(true);
await wait(duration, signal);
}
function reset(duration = 640, signal) {
return focus({ ...STANDARD_SHOT, duration, signal });
}
function shake(intensityPx = 6, durationMs = 320) {
if (prefersReducedMotion() || performance.now() < movingUntil) return;
shakeEl.style.setProperty('--shake-px', `${intensityPx}px`);
shakeEl.classList.remove('is-shaking');
void shakeEl.offsetWidth;
shakeEl.classList.add('is-shaking');
setTimeout(() => shakeEl.classList.remove('is-shaking'), durationMs + 40);
}
function project(x, y) {
const scale = Math.exp(target.logScale);
const { tx, ty } = clampTranslation(target.x, target.y, scale);
return { x: tx + x * scale, y: ty + y * scale, scale };
}
render();
return {
update,
focus,
reset,
shake,
project,
};
}
return { createCameraController };
});
__define('js/core/screen-manager.js', function () {
function createScreenManager({ gameState, onError }) {
const screens = new Map();
let current = null;
let transitioning = false;
return {
register(name, screen) {
screens.set(name, screen);
},
get currentName() {
return current?.name ?? null;
},
async go(name, payload) {
if (transitioning) return false;
const next = screens.get(name);
if (!next) throw new Error(`Unknown screen: ${name}`);
transitioning = true;
gameState.update({ transition: `screen:${name}` });
try {
await current?.screen.exit?.(name);
current = { name, screen: next };
gameState.update({ screen: name });
await next.enter(payload);
return true;
} catch (error) {
onError?.(error);
return false;
} finally {
transitioning = false;
gameState.update({ transition: null });
}
},
};
}
return { createScreenManager };
});
__define('js/gameplay/claw-controller.js', function () {
const { wait, playClassAnimation, prefersReducedMotion } = __require('js/core/motion.js');
const { CRANE_RIG } = __require('js/data/layout.js');
const STATES = CRANE_RIG.claw.states;
const LAST = STATES.length - 1;
function buildClawFrames(clawEl) {
STATES.forEach((state, index) => {
const frame = new Image();
frame.className = 'claw-frame';
frame.src = state.src;
frame.alt = '';
frame.draggable = false;
frame.style.width = `${state.width}px`;
frame.style.height = `${state.height}px`;
if (index === 0) frame.classList.add('is-active');
clawEl.appendChild(frame);
});
}
function createClawController({ clawEl }) {
const frames = Array.from(clawEl.querySelectorAll('.claw-frame'));
let frameIndex = 0;
function show(index) {
frames.forEach((frame, k) => frame.classList.toggle('is-active', k === index));
frameIndex = index;
}
async function stepTo(target, frameMs) {
const ms = prefersReducedMotion() ? 0 : frameMs;
const direction = target > frameIndex ? 1 : -1;
while (frameIndex !== target) {
show(frameIndex + direction);
if (ms) await wait(ms);
}
}
show(0);
return {
open: () => stepTo(0, 70),
close: () => stepTo(LAST, 80),
squeeze: () => playClassAnimation(clawEl, 'is-squeezing', 260),
react: () => playClassAnimation(clawEl, 'is-reacting', 820),
setClosed(closed) {
show(closed ? LAST : 0);
},
};
}
return { buildClawFrames, createClawController };
});
__define('js/gameplay/depth-projection.js', function () {
const { PLATFORM_LAYOUT, BRIDGE_LAYOUT } = __require('js/data/layout.js');
const DEPTH = (() => {
const horizonY = 255;
const vanishX = 960;
const nearGroundY = PLATFORM_LAYOUT.baseY;
const farGroundY = BRIDGE_LAYOUT.deckY;
const farScale = (farGroundY - horizonY) / (nearGroundY - horizonY);
const k = 1 / farScale - 1;
const perspectivePx = 1500;
return Object.freeze({ horizonY, vanishX, nearGroundY, farGroundY, farScale, k, perspectivePx, distancePx: k * perspectivePx });
})();
function depthScale(z) {
return 1 / (1 + DEPTH.k * z);
}
function groundY(z) {
return DEPTH.horizonY + (DEPTH.nearGroundY - DEPTH.horizonY) * depthScale(z);
}
function frontToScreen({ x, y, z }) {
const scale = depthScale(z);
return { x: DEPTH.vanishX + (x - DEPTH.vanishX) * scale, y: DEPTH.horizonY + (y - DEPTH.horizonY) * scale, scale };
}
function screenToFront({ x, y, z }) {
const scale = depthScale(z);
return { x: DEPTH.vanishX + (x - DEPTH.vanishX) / scale, y: DEPTH.horizonY + (y - DEPTH.horizonY) / scale };
}
return { DEPTH, depthScale, groundY, frontToScreen, screenToFront };
});
__define('js/gameplay/crane-controller.js', function () {
const { CRANE_LAYOUT, CRANE_RIG, PLATFORM_LAYOUT } = __require('js/data/layout.js');
const { tween, wait, easings } = __require('js/core/motion.js');
const { buildClawFrames } = __require('js/gameplay/claw-controller.js');
const { DEPTH, depthScale, groundY, frontToScreen, screenToFront } = __require('js/gameplay/depth-projection.js');
const PHASE = Object.freeze({
IDLE: 'idle',
LOWERING_TO_PICK: 'loweringToPick',
GRABBING: 'grabbing',
LIFTING: 'liftingTriangle',
CARRYING: 'carrying',
TRANSPORTING: 'transportingDepth',
ALIGNING: 'aligningWithBridge',
LOWERING_TO_PLACE: 'loweringToPlace',
RELEASING: 'releasing',
RETURNING: 'returning',
});
const MAX_SWAY_DEG = 7;
const LIFT_CLEARANCE = 70;
const DEPTH_TRAVEL_MS = 1900;
const SLEW_PIVOT = Object.freeze({ x: 91.4, y: 56.5 });
const RETURN_MS = 1250;
function clamp(value, min, max) {
return Math.min(max, Math.max(min, value));
}
function sprite(className, src, style = {}) {
const image = new Image();
image.className = className;
image.src = src;
image.alt = '';
image.draggable = false;
Object.assign(image.style, style);
return image;
}
function buildStructure() {
const { tower, jibTile, jibTip, cabin, cabinMount } = CRANE_RIG;
const mount = document.createElement('span');
mount.className = 'crane-cabin-mount';
Object.assign(mount.style, { left: `${cabinMount.left}px`, top: `${cabinMount.top}px`, width: `${cabinMount.width}px`, height: `${cabinMount.height}px` });
const structure = document.createElement('div');
structure.className = 'crane-structure';
const mast = document.createElement('div');
mast.className = 'crane-tower__mast';
Object.assign(mast.style, {
position: 'absolute', left: '17.15px', top: '28.6px', width: '148.5px', height: '523.4px',
backgroundImage: `url("${tower.mastSrc}")`, backgroundSize: '148.5px 92.3px',
});
const jibSide = (className) => {
const face = document.createElement('div');
face.className = `crane-arm__face ${className}`;
const girder = document.createElement('div');
girder.className = 'crane-jib';
Object.assign(girder.style, {
left: '0px', top: '15.5px', width: '1826px', height: '82px',
backgroundImage: `url("${jibTile.src}")`, backgroundSize: '83px 82px',
});
face.append(girder, sprite('crane-jib-tip', jibTip.src, { left: '1826px', top: '15.5px', width: '102.5px', height: '82px' }));
return face;
};
const arm = document.createElement('div');
arm.className = 'crane-arm';
arm.style.transformOrigin = `${SLEW_PIVOT.x}px ${SLEW_PIVOT.y}px`;
const underside = document.createElement('div');
underside.className = 'crane-arm__face crane-arm__face--under';
const { trolley } = CRANE_RIG;
const trolleyImage = sprite('trolley', trolley.src, { position: 'absolute', left: `${-trolley.width / 2}px`, top: `${trolley.top}px`, width: `${trolley.width}px`, height: `${trolley.height}px` });
arm.append(jibSide('crane-arm__face--back'), underside, jibSide('crane-arm__face--front'), trolleyImage);
structure.append(mast,
sprite('crane-base', tower.baseSrc, { position: 'absolute', left: '5.65px', top: '552px', width: '170px', height: '136px' }),
arm,
mount,
sprite('crane-cabin', cabin.src, { position: 'absolute', left: `${cabin.left}px`, top: `${cabin.top}px`, width: `${cabin.width}px`, height: `${cabin.height}px` }),
);
return { structure, arm, trolley: trolleyImage };
}
function buildCraneDom(craneEl, platformEl) {
const { structure, arm, trolley: trolleyImage } = buildStructure();
craneEl.appendChild(structure);
const shadow = document.createElement('div');
shadow.className = 'claw-shadow';
craneEl.appendChild(shadow);
const rig = document.createElement('div');
rig.className = 'trolley-rig';
rig.innerHTML = `
    <div class="pendulum">
      <div class="hoist">
        <span class="cable"></span>
        <div class="hoist__load">
          <div class="claw"></div>
          <div class="claw-cargo"></div>
        </div>
      </div>
    </div>`;
const { cabBeacon } = CRANE_RIG;
const beacon = document.createElement('span');
beacon.className = 'cab-beacon';
Object.assign(beacon.style, { left: `${cabBeacon.left}px`, top: `${cabBeacon.top}px`, width: `${cabBeacon.size}px`, height: `${cabBeacon.size}px` });
beacon.innerHTML = '<span class="cab-beacon__light cab-beacon__light--orange"></span><span class="cab-beacon__light cab-beacon__light--red"></span>';
craneEl.append(rig, beacon);
buildClawFrames(rig.querySelector('.claw'));
return { rig, arm, trolley: trolleyImage, beacon, shadow, platformEl };
}
function createCraneController({ dom, claw, gameState, audio }) {
const { rig, arm, trolley, beacon, shadow, platformEl } = dom;
const pendulumEl = rig.querySelector('.pendulum');
const hoistEl = rig.querySelector('.hoist');
const cargoEl = rig.querySelector('.claw-cargo');
const trolleyHalf = CRANE_RIG.trolley.width / 2;
const motion = { x: CRANE_LAYOUT.homeX, y: CRANE_LAYOUT.restY, depth: 0, sway: 0, swayVelocity: 0 };
const rendered = { x: NaN, y: NaN, sway: NaN, depth: NaN };
let lastX = motion.x;
let lastY = motion.y;
let lastMeasuredVx = 0;
let carried = null;
let carryMaxY = CRANE_LAYOUT.maxY;
let motorRunning = false;
let winchRunning = false;
let sequenceRunning = false;
function setPhase(phase) {
gameState.update({ craneState: phase });
}
function ropeLength() {
return motion.y - CRANE_LAYOUT.pivotY;
}
function renderShadow(scale) {
const ground = groundY(motion.depth);
const heightAbove = PLATFORM_LAYOUT.baseY - motion.y;
const closeness = clamp(1 - (heightAbove - 260) / 560, 0, 1);
const swayOffset = Math.sin((motion.sway * Math.PI) / 180) * (ropeLength() + 80) * scale;
const overYard = motion.depth < 0.06 && !platformEl.classList.contains('is-away')
&& motion.x > PLATFORM_LAYOUT.deckLeft - 40 && motion.x < PLATFORM_LAYOUT.deckRight + 40;
const overScene = motion.depth >= 0.06;
const worldX = carried ? motion.x + (carried.centroid[0] - carried.grabX * carried.width) : motion.x;
const centreX = frontToScreen({ x: worldX, y: 0, z: motion.depth }).x;
const width = carried ? (carried.width / 170) * 0.9 : 1;
const opacity = carried ? 0.5 + closeness * 0.4 : 0.45 + closeness * 0.55;
shadow.style.opacity = carried || overYard || overScene ? opacity.toFixed(2) : '0';
const spread = (1.15 - closeness * 0.35) * scale;
shadow.style.transform = `translate(${(centreX + swayOffset).toFixed(1)}px, ${(ground + 4 * scale).toFixed(1)}px) scale(${(spread * width).toFixed(3)}, ${spread.toFixed(3)})`;
}
function render() {
const scale = depthScale(motion.depth);
if (motion.x !== rendered.x || motion.depth !== rendered.depth) {
const back = motion.depth * DEPTH.distancePx;
const across = motion.x - SLEW_PIVOT.x;
const slew = (Math.atan2(back, across) * 180) / Math.PI;
const reach = Math.hypot(across, back);
arm.style.transform = back > 0.01 ? `rotateY(${slew.toFixed(3)}deg)` : '';
trolley.style.left = `${(SLEW_PIVOT.x + reach - trolleyHalf).toFixed(2)}px`;
rig.style.transform = back > 0.01 ? `translate3d(${motion.x.toFixed(2)}px, 0, ${(-back).toFixed(2)}px)` : `translateX(${motion.x.toFixed(2)}px)`;
rendered.x = motion.x;
rendered.depth = motion.depth;
}
if (motion.y !== rendered.y) {
hoistEl.style.transform = `translateY(${ropeLength().toFixed(2)}px)`;
rendered.y = motion.y;
}
if (Math.abs(motion.sway - rendered.sway) > 0.01) {
pendulumEl.style.transform = `rotate(${motion.sway.toFixed(2)}deg)`;
rendered.sway = motion.sway;
}
renderShadow(scale);
}
function updateSway(dt, measuredVx) {
const acceleration = (measuredVx - lastMeasuredVx) / dt;
lastMeasuredVx = measuredVx;
const length = Math.max(140, ropeLength() + 90);
const stiffness = 2600 / length;
const damping = carried ? 2.2 : 1.8;
const drive = (-acceleration * (carried ? 0.1 : 0.08) * 57.3) / length;
motion.swayVelocity += (drive - motion.sway * stiffness - motion.swayVelocity * damping) * dt;
motion.sway = clamp(motion.sway + motion.swayVelocity * dt, -MAX_SWAY_DEG, MAX_SWAY_DEG);
}
function setLoop(name, on, options) {
if (on) audio.startLoop(name, options);
else audio.stopLoop(name);
}
function update(dt) {
if (dt <= 0) return;
const measuredVx = (motion.x - lastX) / dt;
const measuredVy = (motion.y - lastY) / dt;
lastX = motion.x;
lastY = motion.y;
updateSway(dt, measuredVx);
const travelling = Math.abs(measuredVx) > 6;
const winching = Math.abs(measuredVy) > 6;
trolley.classList.toggle('is-running', travelling);
if (!sequenceRunning) {
if (travelling !== motorRunning) {
motorRunning = travelling;
setLoop('craneMotor', travelling, { heavy: Boolean(carried) });
}
if (winching !== winchRunning) {
winchRunning = winching;
setLoop('winch', winching);
}
}
beacon.classList.toggle('is-flashing', travelling || winching || sequenceRunning);
render();
}
function runScripted({ duration, ease = easings.mechanical, signal, apply }) {
return tween({ from: 0, to: 1, duration, ease, signal, onUpdate: apply });
}
function glideTo(x, { duration, ease, signal } = {}) {
const from = motion.x;
const to = clamp(x, CRANE_LAYOUT.minX, CRANE_LAYOUT.maxX);
if (Math.abs(to - from) < 0.5) return Promise.resolve();
const ms = duration ?? clamp((Math.abs(to - from) / CRANE_LAYOUT.maxSpeed) * 1000 * 1.15, 160, 1100);
return runScripted({ duration: ms, ease, signal, apply: (t) => { motion.x = from + (to - from) * t; } });
}
function hoistTo(y, { duration, ease, signal } = {}) {
const from = motion.y;
const to = clamp(y, CRANE_LAYOUT.restY, CRANE_LAYOUT.maxY);
if (Math.abs(to - from) < 0.5) return Promise.resolve();
const ms = duration ?? clamp((Math.abs(to - from) / (CRANE_LAYOUT.hoistSpeed * 1.25)) * 1000 * 1.15, 160, 1100);
return runScripted({ duration: ms, ease, signal, apply: (t) => { motion.y = from + (to - from) * t; } });
}
async function settleSway(signal, duration = 220) {
if (Math.abs(motion.sway) < 0.05 && Math.abs(motion.swayVelocity) < 0.5) return;
await tween({ from: motion.sway, to: 0, duration, ease: easings.outCubic, signal, onUpdate: (value) => { motion.sway = value; motion.swayVelocity = 0; } });
}
function clawTopAboveYard(option, clearance) {
const hang = CRANE_LAYOUT.gripOffsetY - option.grabY + 2 + option.baseOffset;
return clamp(PLATFORM_LAYOUT.baseY - clearance - hang, CRANE_LAYOUT.restY, CRANE_LAYOUT.maxY);
}
function attach(option) {
carried = option;
carryMaxY = clawTopAboveYard(option, LIFT_CLEARANCE);
option.element.classList.add('is-carried');
option.element.style.left = `${-option.grabX * option.width}px`;
option.element.style.top = `${-option.grabY + 2}px`;
cargoEl.appendChild(option.element);
}
function release() {
if (!carried) return null;
const option = carried;
const claw = frontToScreen({ x: motion.x, y: motion.y, z: motion.depth });
const scale = claw.scale;
carried = null;
carryMaxY = CRANE_LAYOUT.maxY;
const left = claw.x - option.grabX * option.width * scale;
const top = claw.y + (CRANE_LAYOUT.gripOffsetY - option.grabY + 2) * scale;
option.element.classList.remove('is-carried');
return { option, left, top, scale };
}
async function withSequence(run) {
if (sequenceRunning) return null;
sequenceRunning = true;
if (winchRunning) {
winchRunning = false;
audio.stopLoop('winch');
}
if (motorRunning) {
motorRunning = false;
audio.stopLoop('craneMotor');
}
try {
return await run();
} finally {
sequenceRunning = false;
}
}
function swingImpulse(amount) {
motion.swayVelocity += amount;
}
return {
update,
glideTo,
teleport(x, y = CRANE_LAYOUT.restY) {
motion.x = clamp(x, CRANE_LAYOUT.minX - 700, CRANE_LAYOUT.maxX + 700);
motion.y = y;
motion.depth = 0;
lastX = motion.x;
lastY = motion.y;
lastMeasuredVx = 0;
motion.sway = 0;
motion.swayVelocity = 0;
render();
},
pickUp(option, { signal } = {}) {
return withSequence(async () => {
if (carried) return false;
setPhase(PHASE.LOWERING_TO_PICK);
audio.play('clawOpen');
await claw.open();
if (motion.depth > 0) {
const from = motion.depth;
await runScripted({ duration: 220, ease: easings.outCubic, signal, apply: (t) => { motion.depth = from * (1 - t); } });
motion.depth = 0;
}
await glideTo(option.grabStageX, { signal, duration: 220 });
await settleSway(signal);
audio.play('winchDown');
await hoistTo(option.grabStageY - CRANE_LAYOUT.gripOffsetY + 6, { signal, ease: easings.outCubic });
setPhase(PHASE.GRABBING);
await wait(90, signal);
audio.play('clawClose');
await claw.close();
attach(option);
audio.play('pickup');
audio.play('boing');
option.element.classList.add('is-lifted');
setTimeout(() => option.element.classList.remove('is-lifted'), 520);
await claw.squeeze();
await wait(60, signal);
setPhase(PHASE.LIFTING);
audio.play('winchUp');
await hoistTo(carryMaxY, { signal, duration: 520, ease: easings.outCubic });
swingImpulse(5);
setPhase(PHASE.CARRYING);
return true;
});
},
transportToBridge(target, { signal } = {}) {
return withSequence(async () => {
if (!carried) return null;
setPhase(PHASE.TRANSPORTING);
const seat = target(depthScale(1));
const spot = screenToFront({ x: seat.x, y: seat.y, z: 1 });
audio.play('winchUp');
swingImpulse(-6);
await hoistTo(CRANE_LAYOUT.restY, { signal, duration: 560, ease: easings.outCubic });
await wait(80, signal);
audio.startLoop('craneMotor', { heavy: true });
audio.play('whoosh');
swingImpulse(12);
const start = { x: motion.x, depth: motion.depth };
try {
await runScripted({
duration: Math.max(420, DEPTH_TRAVEL_MS * (1 - start.depth)),
ease: easings.linear,
signal,
apply: (t) => {
motion.depth = start.depth + (1 - start.depth) * easings.travel(t);
motion.x = start.x + (spot.x - start.x) * easings.inOutCubic(Math.min(1, t * 1.08));
},
});
} finally {
audio.stopLoop('craneMotor');
}
swingImpulse(-9);
setPhase(PHASE.ALIGNING);
await glideTo(spot.x, { signal, duration: 200, ease: easings.outCubic });
await settleSway(signal, 300);
await wait(90, signal);
setPhase(PHASE.LOWERING_TO_PLACE);
audio.play('winchDown');
await hoistTo(spot.y, { signal, duration: 760, ease: easings.outCubic });
audio.play('placement');
audio.play('ding');
await wait(110, signal);
setPhase(PHASE.RELEASING);
audio.play('clawOpen');
await claw.open();
return release();
});
},
discardCargo() {
const released = release();
released?.option.element.remove();
claw.setClosed(false);
},
alarm(on) {
beacon.classList.toggle('is-alarm', Boolean(on));
},
liftAway({ signal } = {}) {
audio.play('winchUp');
return hoistTo(CRANE_LAYOUT.restY, { signal, duration: 520, ease: easings.outCubic });
},
returnHome({ signal, x = CRANE_LAYOUT.homeX } = {}) {
return withSequence(async () => {
setPhase(PHASE.RETURNING);
const from = { x: motion.x, y: motion.y, depth: motion.depth };
const to = { x: clamp(x, CRANE_LAYOUT.minX, CRANE_LAYOUT.maxX), y: CRANE_LAYOUT.restY };
audio.startLoop('craneMotor');
try {
await runScripted({
duration: from.depth > 0.01 ? RETURN_MS : clamp((Math.abs(to.x - from.x) / CRANE_LAYOUT.maxSpeed) * 1150, 160, 1100),
ease: easings.inOutCubic,
signal,
apply: (t) => {
motion.depth = from.depth * (1 - t);
motion.x = from.x + (to.x - from.x) * t;
motion.y = from.y + (to.y - from.y) * t;
},
});
} finally {
audio.stopLoop('craneMotor');
motion.depth = Math.max(0, motion.depth);
swingImpulse(8);
setPhase(PHASE.IDLE);
}
});
},
};
}
return { buildCraneDom, createCraneController };
});
__define('js/gameplay/bubble-shape.js', function () {
const BUBBLE = Object.freeze({
stroke: 6,
radius: 28,
tailBase: 0.2,
tailBaseMax: 120,
tailLen: 0.3,
tailLenMin: 52,
tailLenMax: 84,
});
const lim = (v, a, b) => (v < a ? a : v > b ? b : v);
const f = (n) => (Math.round(n * 10) / 10).toString();
function bubblePath(w, h, tail = { at: 0.15, lean: -1 }) {
const s = BUBBLE.stroke;
const r = Math.max(18, Math.min(BUBBLE.radius, w * 0.08, h * 0.3));
const x0 = s / 2;
const y0 = s / 2;
const x1 = w - s / 2;
const y1 = h - s / 2;
const L = tail.len ? Math.max(BUBBLE.tailLenMin, tail.len) : lim(h * BUBBLE.tailLen, BUBBLE.tailLenMin, BUBBLE.tailLenMax);
const bw = Math.min(BUBBLE.tailBaseMax, w * BUBBLE.tailBase, L * 0.8, tail.len ? 54 : Infinity);
const lean = (tail.dx ?? tail.lean) < 0 ? -1 : 1;
const cx = lim(tail.at * w, r + bw / 2 + 6, w - r - bw / 2 - 6);
const b0 = cx - bw / 2;
const b1 = cx + bw / 2;
const tipX = cx + (tail.dx ?? lean * bw * 0.62);
const tipY = y1 + L;
let d = `M${f(x0 + r)} ${f(y0)} H${f(x1 - r)} A${f(r)} ${f(r)} 0 0 1 ${f(x1)} ${f(y0 + r)} `
+ `V${f(y1 - r)} A${f(r)} ${f(r)} 0 0 1 ${f(x1 - r)} ${f(y1)} `;
if (lean < 0) {
d += `H${f(b1)} C${f(b1 - bw * 0.08)} ${f(y1 + L * 0.62)}, ${f(tipX + bw * 0.34)} ${f(tipY - L * 0.28)}, ${f(tipX)} ${f(tipY)} `
+ `C${f(tipX + bw * 0.06)} ${f(tipY - L * 0.5)}, ${f(b0 + bw * 0.1)} ${f(y1 + L * 0.3)}, ${f(b0)} ${f(y1)} `;
} else {
d += `H${f(b1)} C${f(b1 - bw * 0.1)} ${f(y1 + L * 0.3)}, ${f(tipX - bw * 0.06)} ${f(tipY - L * 0.5)}, ${f(tipX)} ${f(tipY)} `
+ `C${f(tipX - bw * 0.34)} ${f(tipY - L * 0.28)}, ${f(b0 + bw * 0.08)} ${f(y1 + L * 0.62)}, ${f(b0)} ${f(y1)} `;
}
d += `H${f(x0 + r)} A${f(r)} ${f(r)} 0 0 1 ${f(x0)} ${f(y1 - r)} V${f(y0 + r)} A${f(r)} ${f(r)} 0 0 1 ${f(x0 + r)} ${f(y0)} Z`;
return { d, tailLen: L, tip: [tipX, tipY] };
}
function fitBubble(svg, box, tail) {
const w = Math.max(60, Math.round(box.offsetWidth));
const h = Math.max(40, Math.round(box.offsetHeight));
const { d, tailLen, tip } = bubblePath(w, h, tail);
svg.setAttribute('viewBox', `0 0 ${w} ${h + tailLen}`);
svg.style.width = `${w}px`;
svg.style.height = `${h + tailLen}px`;
svg.querySelectorAll('path').forEach((path) => path.setAttribute('d', d));
return tip;
}
return { fitBubble };
});
__define('js/data/vo-word-times.js', function () {
const VO_WORD_TIMES = Object.freeze({
"vo001": [
350,
542,
944,
1136,
1328,
2044,
2920,
3070,
3382,
3574,
4150,
4342,
4726,
4918
],
"vo021": [
300,
516,
733,
1599,
2260,
2422,
2738,
2955,
3402,
3618,
3944,
4161,
4378,
4970,
5494
],
"vo022": [
320,
544,
918,
1272
],
"vo023": [
300,
673,
1058,
1251,
1683,
2036,
2349,
2834,
3027,
3762,
4215
],
"vo024": [
300,
630,
795,
960,
1225,
1920,
2830,
2995,
3325
],
"vo025": [
300,
527,
981,
1208,
1662,
1889,
2116
],
"vo026": [
280,
460,
740,
920,
1280,
1640,
1820
],
"vo027": [
300,
610,
990,
1180,
1540,
1890,
2270,
3140,
3330,
3710,
4020,
4400
],
"vo028": [
260,
409,
558,
936,
1334,
1482
],
"vo065": [
290,
473,
840,
1207,
1390,
1923,
2107,
2723
],
"vo029": [
280,
568,
944,
1132,
1559,
1935,
2311,
2499,
3015,
3293,
4044
],
"vo030": [
330,
506,
681,
857,
1162,
1468,
1819
],
"vo066": [
330,
534,
738,
1146,
1644,
2028,
2232,
2436
],
"vo032": [
250,
512,
775
],
"vo033": [
190,
431,
1110,
1233,
1716,
1957,
2198
],
"vo031": [
320,
629,
1026,
1224,
1573,
1771,
2169,
2676,
2964,
3811,
4010,
5673
],
"vo034": [
320,
515,
710,
1210
],
"vo035": [
340,
1200,
1392,
1934,
2266
],
"vo036": [
330,
574,
1279,
1957,
2331
],
"vo037": [
320,
510,
700,
890,
1270,
1840,
2030
],
"vo038": [
330,
550,
960,
1500,
1960,
2180,
2690,
4780,
5010,
5230,
5570,
6310
],
"vo039": [
330,
638,
1032,
1580,
1778,
2125,
2690,
3085,
3282,
4178,
4625,
6135
],
"vo040": [
320,
535,
749,
964,
1298,
1828,
3242
],
"vo067": [
320,
622,
925,
2140,
2985,
3428
],
"vo041": [
330,
682,
1065,
1407,
1799,
2182,
2906,
3097,
4234,
4566,
5100,
5291,
5867
],
"vo042": [
320,
479,
1028,
1187,
1346,
1505,
1823,
2222
],
"vo068": [
340,
511,
962,
1304,
1885,
2055,
2597,
2938
],
"vo043": [
320,
622,
1006,
1338,
1680,
2065,
2619,
2811,
3579,
3771,
4535,
4848,
6196
],
"vo044": [
320,
570,
820,
1070,
1440,
2860
],
"vo045": [
320,
1910,
2000,
2260,
2450,
2640,
2980,
3360,
3920
],
"vo046": [
320,
531,
1263,
1686
],
"vo069": [
320,
553,
1189,
2044,
2277,
2860,
3093,
4164
],
"vo047": [
330,
666,
1098,
1574,
1790,
2654,
3216,
3622
],
"vo048": [
320,
493,
1015,
1608,
1954,
2216,
2389,
2562,
3045
],
"vo049": [
330,
693,
886,
1489,
1772,
2158,
2521,
2714
],
"vo050": [
320,
520,
1060,
1260,
1750,
2950,
3540
],
"vo051": [
350,
551,
862,
1264,
1466,
1927,
2740,
3271,
3472,
4093,
4796,
4997,
5618
],
"vo052": [
320,
1155,
1347
],
"vo053": [
320,
2660,
2750,
2840,
2930,
3136,
3567
],
"vo054": [
320,
515,
869,
1453,
2521
],
"vo070": [
370,
1015,
1320,
2255,
2470,
2685
],
"vo055": [
320,
510,
790,
1360,
1980,
2310,
2690,
3120
],
"vo057": [
490,
1560,
1660,
2130,
2290
],
"vo058": [
320,
2040,
2130,
2482,
2708
],
"vo059": [
330,
2520,
2610,
2700,
3050,
3410
],
"vo060": [
320,
3500,
3590,
3680,
3770,
3860,
3950
],
"vo061": [
320,
1830,
2015,
2818,
3055
],
"vo062": [
330,
3440,
3530,
3801,
4089,
4547,
4725
],
"vo056": [
320,
514,
1185,
1379,
1702
],
"vo063": [
320,
623,
1009,
1462,
1655,
2444,
2816,
3259,
3452,
4078,
4271,
4574
],
"vo071": [
320,
544,
1592
],
"vo064": [
360,
600
],
"vo072": [
320,
475,
1530,
1638,
1943,
2342,
2496
],
"vo073": [
320,
536,
1980,
2087,
2302,
2518,
2923,
3139
],
"vo074": [
330,
623,
1028,
1411,
1754,
2472,
3088,
3391,
3796,
3999,
4404
],
"vo075": [
320,
512,
925,
1118,
1502,
1695,
1998,
2382,
2765
],
"vo076": [
590,
807,
1760,
1980,
2657,
3090,
3307
],
"vo077": [
320,
631,
813,
1176,
1447
],
"vo078": [
320,
629,
1007,
1196,
2164,
2483,
2951,
3429,
3918,
4526,
4835,
5732
],
"vo079": [
480,
642,
803,
1175,
1516,
1929,
2201,
2362,
2685,
3117
],
"vo080": [
320,
593,
987
],
"vo081": [
320,
535,
750,
1270,
1575,
1990,
2325,
2540,
3190
],
"vo082": [
330,
965,
2160,
2250,
2611,
3035,
3246
],
"vo083": [
320,
572,
1215,
1468,
1972,
2315
],
"vo084": [
320,
658,
827,
995,
1164,
1483,
1652,
2270,
2798,
3136,
3305,
3474,
4430,
4807,
4976
],
"vo085": [
410,
590,
1060,
1420,
2000,
2180,
2450,
2730,
3770
],
"vo086": [
330,
506,
681,
1032,
1208,
1999,
2175,
2526,
3058,
3233,
3409
],
"vo087": [
330,
574,
729,
1037,
1191
],
"vo088": [
320,
712,
1118
],
"vo089": [
320,
567
],
"vo090": [
320,
550,
1660,
2010,
2240,
2700,
2930
],
"vo091": [
330,
538,
1630,
1720,
1843,
2171,
3004
],
"vo092": [
330,
554,
779,
1318,
1912
],
"vo093": [
340,
551,
1660,
1750,
2274,
2695,
3226,
3437
],
"vo094": [
320,
533,
1007,
1533,
1997,
2423,
2857
],
"vo095": [
320,
725,
928,
1130,
2170,
2318,
2723,
2926,
3129,
5520,
6127,
6690
],
"vo096": [
320,
522,
3140,
3230,
3320,
3410,
3500,
3685
],
"vo097": [
320,
708,
1740,
2034,
3266,
3932,
4330,
4538,
4746,
5432,
5750,
5958
],
"vo098": [
320,
664,
1303,
1751,
2366,
2590,
3074,
3629,
4661
],
"vo099": [
320,
510,
4220,
4310,
4400,
4490,
4580,
4670,
4760,
4850,
4940,
5030
],
"vo100": [
320,
489,
2830,
2920,
3010,
3100
],
"vo101": [
320,
622,
2120,
2237,
2991,
3193
],
"vo102": [
340,
708,
892,
1659,
1843,
2027,
2675,
2858,
3292
],
"vo103": [
320,
526,
1050,
1229,
2145,
2798,
3005,
3527
],
"vo104": [
320,
791,
1237,
1472,
1898,
2589
],
"vo105": [
320,
566,
981,
1227,
1472,
2280,
2473,
3069,
3314
],
"vo106": [
320,
522,
1540,
1656
],
"vo107": [
330,
592,
765,
938
],
"vo108": [
370,
683,
886,
1089,
2560,
2658,
3131,
3334,
3537
],
"vo109": [
330,
507,
860,
1037,
1620,
2103,
2280,
2833,
3010,
3187,
3363
],
"vo110": [
330,
505,
1225,
1570,
2430,
2910,
3245,
3550,
4380,
4735,
4910,
5085
],
"vo111": [
320,
461,
1133,
1745,
1885,
2276
],
"vo112": [
330,
531,
934,
1135,
1827,
2229,
2431,
3003,
3405,
3606,
3808
],
"vo113": [
410,
610,
1119,
1408,
2167,
2566,
2766,
3165,
3863,
4262,
4462
],
"vo114": [
320,
522,
1328,
1731,
2324,
2525
]
});
return { VO_WORD_TIMES };
});
__define('js/gameplay/feedback-controller.js', function () {
const { wait, playClassAnimation, prefersReducedMotion } = __require('js/core/motion.js');
const { fitBubble } = __require('js/gameplay/bubble-shape.js');
const { VO_WORD_TIMES } = __require('js/data/vo-word-times.js');
const READING_MS_PER_CHARACTER = 42;
const escapeHtml = (value) => value.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function revealWords(element, text, totalMs, focus = null, { times = null, rate = 1, started = null } = {}) {
element.textContent = '';
const screenReaderCopy = document.createElement('span');
screenReaderCopy.className = 'visually-hidden';
screenReaderCopy.textContent = text;
const line = document.createElement('span');
line.className = 'reveal-line';
line.setAttribute('aria-hidden', 'true');
const start = focus ? text.indexOf(focus) : -1;
const end = start + (focus?.length ?? 0);
const words = [];
let offset = 0;
for (const word of text.split(' ')) {
const at = text.indexOf(word, offset);
offset = at + word.length;
const bare = word.replace(/[.,!?;:]+$/, '');
words.push({ word, key: start >= 0 && at >= start && at + bare.length <= end });
}
const step = words.length > 1 ? Math.max(40, Math.min(220, (totalMs - 300) / (words.length - 1))) : 0;
const reduced = prefersReducedMotion() || totalMs <= 0;
const synced = Array.isArray(times) && times.length === words.length;
const delayOf = (i) => (reduced ? 0 : Math.round(synced ? times[i] / rate : i * step));
line.innerHTML = words.map(({ word, key }, i) => `<span class="w${key ? ' key' : ''}" style="--wdly:${delayOf(i)}ms">${escapeHtml(word)}</span>`).join(' ');
if (reduced) line.classList.add('is-instant');
if (!reduced && started) {
line.classList.add('is-waiting');
started.then(() => line.classList.remove('is-waiting'));
}
element.append(screenReaderCopy, line);
return wait(reduced ? 0 : delayOf(words.length - 1) + 460);
}
function hugWords(box, textEl) {
const words = [...textEl.querySelectorAll('.reveal-line .w')];
if (!words.length) return;
const lines = new Map();
for (const word of words) {
const top = word.offsetTop;
const line = lines.get(top) ?? { left: Infinity, right: -Infinity };
line.left = Math.min(line.left, word.offsetLeft);
line.right = Math.max(line.right, word.offsetLeft + word.offsetWidth);
lines.set(top, line);
}
const widest = Math.max(...[...lines.values()].map((line) => line.right - line.left));
const css = getComputedStyle(box);
const padding = parseFloat(css.paddingLeft) + parseFloat(css.paddingRight);
box.style.width = `${Math.ceil(widest + padding + 2)}px`;
}
function createFeedbackController({ overlaysEl, voice, builder }) {
let bubbleEl = null;
function speakAndType(element, text, { speaker, focus = null }) {
const spoken = voice.say(text, { speaker });
const typingMs = spoken.spoke ? Math.max(300, (spoken.seconds - 0.35) * 1000) : Math.min(2600, text.length * READING_MS_PER_CHARACTER);
revealWords(element, text, typingMs, focus, { times: spoken.clipId ? VO_WORD_TIMES[spoken.clipId] : null, rate: spoken.rate ?? 1, started: spoken.started });
return spoken.finished;
}
return {
showBubble(text, { anchor, speaker = 'builder', tail = { at: 0.12, lean: -1 }, className = '', minTop = 24 } = {}) {
this.hideBubble({ instant: true });
bubbleEl = document.createElement('div');
bubbleEl.className = `speech-bubble ${className || 'speech-bubble--cab'}`;
bubbleEl.innerHTML = '<svg class="speech-bubble__shape" aria-hidden="true"><path class="speech-bubble__face"/></svg><p class="speech-bubble__text"></p>';
overlaysEl.appendChild(bubbleEl);
const finished = speakAndType(bubbleEl.querySelector('.speech-bubble__text'), text, { speaker });
hugWords(bubbleEl, bubbleEl.querySelector('.speech-bubble__text'));
const shape = anchor && tail.bottom != null
? { ...tail, len: anchor.y - Math.max(tail.bottom, minTop + bubbleEl.offsetHeight) }
: tail;
const tip = fitBubble(bubbleEl.querySelector('.speech-bubble__shape'), bubbleEl, shape);
if (anchor) {
bubbleEl.style.left = `${Math.round(anchor.x - tip[0])}px`;
bubbleEl.style.top = `${Math.round(Math.max(minTop, anchor.y - tip[1]))}px`;
bubbleEl.style.transformOrigin = `${Math.round(tip[0])}px ${Math.round(tip[1])}px`;
}
playClassAnimation(bubbleEl, 'is-entering', 620);
if (speaker === 'builder') builder?.talkUntil(finished);
return { element: bubbleEl, finished };
},
async hideBubble({ instant = false } = {}) {
const bubble = bubbleEl;
if (!bubble) return;
bubbleEl = null;
if (instant || prefersReducedMotion()) {
bubble.remove();
return;
}
await playClassAnimation(bubble, 'is-leaving', 400);
bubble.remove();
},
};
}
return { revealWords, hugWords, createFeedbackController };
});
__define('js/gameplay/effects.js', function () {
const { prefersReducedMotion } = __require('js/core/motion.js');
const CONFETTI_COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'];
function random(min, max) {
return min + Math.random() * (max - min);
}
function createEffects({ fxLayer }) {
function spawn(className, x, y, { tag = 'div', src, lifetime = 1000, vars = {} } = {}) {
const element = document.createElement(tag);
element.className = className;
if (src) {
element.src = src;
element.alt = '';
element.draggable = false;
}
element.style.left = `${x}px`;
element.style.top = `${y}px`;
for (const [name, value] of Object.entries(vars)) element.style.setProperty(name, value);
fxLayer.appendChild(element);
setTimeout(() => element.remove(), lifetime);
return element;
}
function sparkShower(x, y, { count = 12, spread = 1, power = 1 } = {}) {
for (let i = 0; i < count; i += 1) {
const angle = (-90 + random(-85, 85) * spread) * (Math.PI / 180);
const speed = random(70, 160) * power;
const ms = random(520, 900);
const outer = spawn('fx-spark-x', x, y, {
lifetime: ms + 60,
vars: { '--dx': `${(Math.cos(angle) * speed).toFixed(1)}px`, '--ms': `${ms.toFixed(0)}ms` },
});
const dot = document.createElement('i');
dot.className = 'fx-spark-dot';
dot.style.setProperty('--up', `${(Math.sin(angle) * speed * 0.55).toFixed(1)}px`);
dot.style.setProperty('--fall', `${random(45, 95).toFixed(0)}px`);
dot.style.setProperty('--size', `${random(3, 6).toFixed(1)}px`);
outer.appendChild(dot);
}
}
return {
arc(x, y, { ms = 1100, sputter = false } = {}) {
if (prefersReducedMotion()) {
spawn('fx-weld-glow fx-weld-glow--still', x, y, { lifetime: 600 });
return;
}
const flicker = sputter ? ' fx-arc--sputter' : '';
spawn(`fx-arc-light${flicker}`, x, y, { lifetime: ms });
spawn(`fx-arc-core${flicker}`, x, y, { lifetime: ms });
const spray = setInterval(() => sparkShower(x, y, { count: sputter ? 1 : 3, power: 0.75 }), sputter ? 150 : 75);
const smoke = setInterval(() => spawn('fx-smoke', x + random(-5, 5), y - 4, { lifetime: 1500 }), 420);
setTimeout(() => {
clearInterval(spray);
clearInterval(smoke);
if (sputter) {
spawn('fx-smoke', x, y - 6, { lifetime: 1500 });
return;
}
spawn('fx-weld-glow fx-weld-glow--warm', x, y, { lifetime: 1300 });
}, ms);
},
splash(x, y) {
spawn('fx-ripple', x, y, { tag: 'img', src: 'assets/images/fx/ripple-1.webp', lifetime: 1000 });
setTimeout(() => spawn('fx-ripple', x + random(-20, 20), y + 6, { tag: 'img', src: 'assets/images/fx/ripple-2.webp', lifetime: 1000 }), 140);
if (prefersReducedMotion()) return;
for (let i = 0; i < 7; i += 1) {
spawn('fx-drop', x + random(-30, 30), y - 6, { lifetime: 800, vars: { '--dx': `${random(-34, 34)}px` } });
}
},
confetti(count = 110) {
if (prefersReducedMotion()) return;
for (let i = 0; i < count; i += 1) {
const piece = spawn('fx-confetti', random(0, 1920), -30, {
lifetime: 6200,
vars: { '--dur': `${random(2600, 4400)}ms`, '--delay': `${random(0, 1600)}ms` },
});
piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
piece.style.transform = `rotate(${random(0, 360)}deg)`;
}
},
clear() {
fxLayer.replaceChildren();
},
};
}
return { createEffects };
});
__define('js/data/yard-frames.js', function () {
const YARD_FRAMES = Object.freeze([
{ id: 'scalene', vertices: [[300, 0], [282.59, 137.84], [0, 137.84]] },
{ id: 'acute', vertices: [[121.21, 0], [0, 210], [242.43, 210]] },
{ id: 'right', vertices: [[0, 0], [0, 210], [167.5, 210]] },
{ id: 'isosceles', vertices: [[150, 0], [300, 68.92], [0, 68.92]] },
{ id: 'equilateral', vertices: [[121.24, 0], [0, 210], [242.49, 210]] },
].map(Object.freeze));
return { YARD_FRAMES };
});
__define('js/gameplay/frame-shapes.js', function () {
const SVG_NS = 'http://www.w3.org/2000/svg';
const ART = 'assets/images/frame/';
const PAD = 24;
const BEAM_WIDTH = 16;
const PLATE_RADIUS = 13;
const BEAM = Object.freeze({ l: `${ART}beam-l-v2.webp`, m: `${ART}beam-m-v2.webp`, r: `${ART}beam-r-v2.webp`, h: 158, capL: 128, capR: 128, tile: 128, boltAt: 80, scale: 1.25 });
const JOINT = Object.freeze({ src: `${ART}joint-v2.webp`, width: 268, height: 235, plate: 240 });
let patternSeq = 0;
const FRAME_IMAGES = [BEAM.l, BEAM.m, BEAM.r, JOINT.src];
function svgElement(name, attributes = {}) {
const element = document.createElementNS(SVG_NS, name);
for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
return element;
}
function image(href, attributes = {}) {
const element = svgElement('image', attributes);
element.setAttribute('href', href);
return element;
}
function createBeam(x1, y1, x2, y2) {
const length = Math.hypot(x2 - x1, y2 - y1) || 1;
const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
const h = BEAM_WIDTH * BEAM.scale;
const k = h / BEAM.h;
const overhang = BEAM.boltAt * k;
const capL = BEAM.capL * k;
const capR = BEAM.capR * k;
const middle = Math.max(0.5, length + overhang * 2 - capL - capR);
const y = (-h / 2).toFixed(2);
const slice = (href, x, w) => image(href, { preserveAspectRatio: 'none', x: x.toFixed(2), y, width: w.toFixed(2), height: h.toFixed(2) });
const id = `frame-beam-tile-${(patternSeq += 1)}`;
const tileW = (BEAM.tile * k).toFixed(3);
const pattern = svgElement('pattern', { id, patternUnits: 'userSpaceOnUse', x: (-overhang + capL).toFixed(2), y, width: tileW, height: h.toFixed(2) });
pattern.appendChild(image(BEAM.m, { preserveAspectRatio: 'none', width: tileW, height: h.toFixed(2) }));
const defs = svgElement('defs');
defs.appendChild(pattern);
const body = svgElement('g', { class: 'tube__body' });
body.append(
slice(BEAM.l, -overhang, capL),
svgElement('rect', { x: (-overhang + capL - 0.4).toFixed(2), y, width: (middle + 0.8).toFixed(2), height: h.toFixed(2), fill: `url(#${id})` }),
slice(BEAM.r, -overhang + capL + middle, capR),
);
const place = svgElement('g', { class: 'tube__place', transform: `translate(${x1.toFixed(1)} ${y1.toFixed(1)}) rotate(${angle.toFixed(2)})` });
place.append(defs, body);
const group = svgElement('g', { class: 'tube tube--steel frame__beam' });
group.appendChild(place);
return group;
}
function createPlate(x, y) {
const w = (PLATE_RADIUS * 2.3 * JOINT.width) / JOINT.plate;
const h = (PLATE_RADIUS * 2.3 * JOINT.height) / JOINT.plate;
const group = svgElement('g', { class: 'frame__plate' });
group.appendChild(image(JOINT.src, { class: 'frame__plate-art', x: (x - w / 2).toFixed(1), y: (y - h / 2).toFixed(1), width: w.toFixed(1), height: h.toFixed(1) }));
return group;
}
function buildFrameSvg({ vertices }, { scale = 1 } = {}) {
const scaled = vertices.map(([x, y]) => [x * scale, y * scale]);
const minX = Math.min(...scaled.map((p) => p[0]));
const minY = Math.min(...scaled.map((p) => p[1]));
const maxX = Math.max(...scaled.map((p) => p[0]));
const maxY = Math.max(...scaled.map((p) => p[1]));
const local = scaled.map(([x, y]) => [x - minX + PAD, y - minY + PAD]);
const width = Math.round(maxX - minX + PAD * 2);
const height = Math.round(maxY - minY + PAD * 2);
const svg = svgElement('svg', { class: 'frame', width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });
for (let i = 0; i < 3; i += 1) {
const [x1, y1] = local[i];
const [x2, y2] = local[(i + 1) % 3];
svg.appendChild(createBeam(x1, y1, x2, y2));
}
for (const [x, y] of local) svg.appendChild(createPlate(x, y));
const top = local.reduce((best, p) => (p[1] < best[1] - 0.5 || (Math.abs(p[1] - best[1]) <= 0.5 && p[0] < best[0]) ? p : best), local[0]);
return {
svg,
width,
height,
localVertices: local,
grabX: top[0] / width,
grabY: top[1],
centroid: [(local[0][0] + local[1][0] + local[2][0]) / 3, (local[0][1] + local[1][1] + local[2][1]) / 3],
baseOffset: maxY - minY + PAD,
};
}
return { FRAME_IMAGES, buildFrameSvg };
});
__define('js/gameplay/yard-controller.js', function () {
const { YARD_FRAMES } = __require('js/data/yard-frames.js');
const { buildFrameSvg } = __require('js/gameplay/frame-shapes.js');
const { PLATFORM_LAYOUT } = __require('js/data/layout.js');
const { wait, playClassAnimation, prefersReducedMotion } = __require('js/core/motion.js');
function createYardController({ platformEl, placedLayerEl }) {
const deck = new Image();
deck.className = 'platform__deck';
deck.src = PLATFORM_LAYOUT.src;
deck.alt = '';
deck.draggable = false;
const framesLayer = document.createElement('div');
framesLayer.className = 'platform__options';
platformEl.append(deck, framesLayer);
const pile = [];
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
function enter(element, delayMs) {
if (prefersReducedMotion()) return;
element.style.animationDelay = `${delayMs}ms`;
element.classList.add('is-entering');
element.addEventListener('animationend', () => {
element.classList.remove('is-entering');
element.style.animationDelay = '';
}, { once: true });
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
enterPlatform: () => playClassAnimation(platformEl, 'is-entering', 800),
showIntroPile() {
if (pile.length) return;
YARD_FRAMES.forEach((frame, index) => {
const item = buildFrame(frame, index);
framesLayer.appendChild(item.element);
pile.push(item);
enter(item.element, index * 90);
});
},
pileItems() {
return [...pile];
},
async clearIntroPile() {
const elements = pile.map((item) => item.element);
pile.length = 0;
await leave(elements);
},
async focusPulseSequence(signal) {
for (const item of pile) {
playClassAnimation(item.element, 'is-focus-pulse', 800);
await wait(prefersReducedMotion() ? 0 : 170, signal);
}
},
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
return { createYardController };
});
__define('js/gameplay/bridge-scenery.js', function () {
const { BRIDGE_LAYOUT, DECK_LAYOUT, PIER_LAYOUT } = __require('js/data/layout.js');
const SPOT_MARKUP = '<span class="hotspot__pulse"></span><span class="hotspot__pool"></span>'
+ '<span class="hotspot__column"><span class="hotspot__flow"></span></span>'
+ '<span class="hotspot__chevrons"><i></i><i></i></span>'
+ '<span class="hotspot__motes"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
function buildPillar(x) {
const { src: sideSrc, srcFront, artWidth, artHeight, width, topY, waterY } = PIER_LAYOUT;
const height = (width * artHeight) / artWidth;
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
function buildDeck(bridgeEl) {
const { x1, x2, scale: k, art, left, tile, right } = DECK_LAYOUT;
const top = BRIDGE_LAYOUT.deckY - (art.stand - art.top) * k;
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
const reflection = deck.cloneNode(true);
reflection.className = 'deck deck--reflection';
reflection.style.transformOrigin = `0 ${PIER_LAYOUT.waterY}px`;
bridgeEl.append(reflection, deck);
return deck;
}
function createBridgeScenery({ bridgeEl }) {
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
return { createBridgeScenery };
});
__define('js/data/water-texture.js', function () {
const WATER_TEXTURE = Object.freeze({
top: 475.00,
height: 605.00,
scripts: Object.freeze({
avif: 'assets/images/background/water-texture.avif.js',
webp: 'assets/images/background/water-texture.webp.js',
}),
avifProbe: 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAHAAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAJG1kYXQSAAoFGAAGBCAyERgACiiihAAAsAxh/Dpbow+A',
});
return { WATER_TEXTURE };
});
__define('js/gameplay/water.js', function () {
const { prefersReducedMotion } = __require('js/core/motion.js');
const { STAGE } = __require('js/data/layout.js');
const { WATER_TEXTURE } = __require('js/data/water-texture.js');
const HORIZON_Y = 486;
const BAND_TOP = WATER_TEXTURE.top;
const BAND_HEIGHT = STAGE.height - BAND_TOP;
const RIPPLE_PX = 12;
const FLOW_PX = 64;
const FLOW_CYCLE_S = 4.2;
const LEFT_BANK = [[486,957], [490,949], [520,869], [560,762], [610,628], [660,494], [710,360], [761,224], [944,224], [960,70], [961,0]];
const RIGHT_BANK = [[486,963], [490,971], [520,1051], [560,1158], [610,1292], [660,1426], [710,1560], [761,1696], [944,1696], [960,1850], [961,1920]];
const QUAY_BLOCK_BOTTOM = 944;
const QUAY_BLOCK_INNER = [224, 1696];
const VERTEX_SHADER = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex;
uniform float uCanvasH;   // canvas height, device px
uniform float uRes;       // canvas px per stage px
uniform float uTime;      // seconds
uniform vec2 uLeft[${LEFT_BANK.length}];
uniform vec2 uRight[${RIGHT_BANK.length}];
const float H = ${HORIZON_Y.toFixed(1)};
const float TOP = ${BAND_TOP.toFixed(2)};
const float BAND = ${(WATER_TEXTURE.height).toFixed(2)};
const float N = ${LEFT_BANK.length - 1}.0;

vec3 painted(vec2 p) {
  vec2 uv = vec2(p.x / ${STAGE.width.toFixed(1)}, (p.y - TOP) / BAND);
  return texture2D(uTex, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
}

void main() {
  float x = gl_FragCoord.x / uRes;
  float y = TOP + (uCanvasH - gl_FragCoord.y) / uRes;
  // Bank edges on this row.
  float L = 1e5;
  float R = -1e5;
  for (int i = 0; i < ${LEFT_BANK.length - 1}; i++) {
    if (y >= uLeft[i].x && y < uLeft[i + 1].x) L = mix(uLeft[i].y, uLeft[i + 1].y, (y - uLeft[i].x) / (uLeft[i + 1].x - uLeft[i].x));
    if (y >= uRight[i].x && y < uRight[i + 1].x) R = mix(uRight[i].y, uRight[i + 1].y, (y - uRight[i].x) / (uRight[i + 1].x - uRight[i].x));
  }
  if (y >= uLeft[${LEFT_BANK.length - 1}].x) L = uLeft[${LEFT_BANK.length - 1}].y;
  if (y >= uRight[${RIGHT_BANK.length - 1}].x) R = uRight[${RIGHT_BANK.length - 1}].y;
  float edge = min(x - L, R - x);
  float underBlock = (x < ${QUAY_BLOCK_INNER[0].toFixed(1)} || x > ${QUAY_BLOCK_INNER[1].toFixed(1)}) ? y - ${QUAY_BLOCK_BOTTOM.toFixed(1)} : 1e5;
  edge = min(edge, underBlock);
  // A strip of untouched painting along the banks, fading in: no shifted copy of the bank edge (it showed as dashes).
  float alpha = smoothstep(6.0, 34.0, edge);
  if (alpha <= 0.0) { gl_FragColor = vec4(0.0); return; }

  // Perspective: s is 0 at the horizon and 1 at the bottom of the screen.
  float s = clamp((y - H) / (${STAGE.height.toFixed(1)} - H), 0.0, 1.0);
  float calm = smoothstep(14.0, 70.0, edge) * smoothstep(0.0, 0.08, s);
  float z = 1.0 / max(s, 0.03);              // depth along the canal
  float wx = (x - 960.0) * z;                // across the canal, in front-row px
  float t = uTime;

  // Ripples: waves rolling toward the viewer, a cross swell, and fine chop.
  float w1 = sin(z * 2.4 - t * 2.0 + sin(wx * 0.0019 + t * 0.35) * 1.7);
  float w2 = sin(z * 5.6 + wx * 0.0034 - t * 2.8);
  float w3 = sin(wx * 0.0058 - z * 1.4 + t * 1.6);
  vec2 ripple = vec2(w3 * 0.65 + w2 * 0.35, w1 * 0.7 + w2 * 0.3) * (${RIPPLE_PX.toFixed(2)} * s * calm);

  // Flow toward the viewer: two phases half a cycle apart, cross-faded, so the loop is seamless.
  float p0 = fract(t / ${FLOW_CYCLE_S.toFixed(2)});
  float p1 = fract(p0 + 0.5);
  float flow = ${FLOW_PX.toFixed(1)} * s * s * calm;
  vec3 c0 = painted(vec2(x, y) + ripple - vec2(0.0, flow * (p0 - 0.5)));
  vec3 c1 = painted(vec2(x, y) + ripple - vec2(0.0, flow * (p1 - 0.5)));
  vec3 color = mix(c1, c0, 1.0 - abs(2.0 * p0 - 1.0));
  // Light catching the wave faces.
  // Light moving on the painted water: wave faces brighten and darken, and catch the sun where waves cross.
  color *= 1.0 + (0.1 * w1 + 0.05 * w2) * s * calm;
  color += vec3(0.16) * smoothstep(0.86, 1.0, w1 * 0.6 + w2 * 0.4) * s * calm;
  gl_FragColor = vec4(color * alpha, alpha);
}`;
function createWaterRenderer(canvas, image) {
const options = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true, powerPreference: 'low-power' };
let gl = null;
try {
gl = canvas.getContext('webgl', options) || canvas.getContext('experimental-webgl', options);
} catch {
gl = null;
}
if (!gl) return null;
let uniforms = null;
let lost = false;
function compile(type, source) {
const shader = gl.createShader(type);
gl.shaderSource(shader, source);
gl.compileShader(shader);
if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader compile failed');
return shader;
}
function uploadTexture() {
const pot = document.createElement('canvas');
pot.width = 2048;
pot.height = 512;
pot.getContext('2d').drawImage(image, 0, 0, pot.width, pot.height);
const texture = gl.createTexture();
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_2D, texture);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pot);
gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
}
function init() {
const program = gl.createProgram();
gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'link failed');
gl.useProgram(program);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const position = gl.getAttribLocation(program, 'aPos');
gl.enableVertexAttribArray(position);
gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
uploadTexture();
const at = (name) => gl.getUniformLocation(program, name);
uniforms = { canvasH: at('uCanvasH'), res: at('uRes'), time: at('uTime') };
gl.uniform1i(at('uTex'), 0);
gl.uniform2fv(at('uLeft'), new Float32Array(LEFT_BANK.flat()));
gl.uniform2fv(at('uRight'), new Float32Array(RIGHT_BANK.flat()));
gl.clearColor(0, 0, 0, 0);
}
try {
init();
} catch (error) {
console.warn('[water] moving water unavailable, the painted water stays still:', error.message);
return null;
}
canvas.addEventListener('webglcontextlost', (event) => {
event.preventDefault();
lost = true;
});
canvas.addEventListener('webglcontextrestored', () => {
try {
init();
lost = false;
} catch {
lost = true;
}
});
return {
draw(now, resolution) {
if (lost) return;
gl.viewport(0, 0, canvas.width, canvas.height);
gl.uniform1f(uniforms.canvasH, canvas.height);
gl.uniform1f(uniforms.res, resolution);
gl.uniform1f(uniforms.time, (now / 1000) % 3600);
gl.clear(gl.COLOR_BUFFER_BIT);
gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
},
};
}
function startWater({ waterLayer }) {
if (prefersReducedMotion()) return;
const canvas = document.createElement('canvas');
canvas.className = 'water-canvas';
canvas.setAttribute('aria-hidden', 'true');
canvas.style.top = `${BAND_TOP}px`;
canvas.style.height = `${BAND_HEIGHT}px`;
waterLayer.appendChild(canvas);
let resolution = 0;
function fitResolution() {
const stageScale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
const next = Math.round(Math.min(1, Math.max(0.5, stageScale * (window.devicePixelRatio || 1))) * 20) / 20;
if (next === resolution) return;
resolution = next;
canvas.width = Math.round(STAGE.width * resolution);
canvas.height = Math.round(BAND_HEIGHT * resolution);
}
loadWaterTexture((image) => {
fitResolution();
const renderer = createWaterRenderer(canvas, image);
if (!renderer) {
canvas.remove();
return;
}
window.addEventListener('resize', fitResolution);
let lastDraw = -Infinity;
const frame = (now) => {
if (!document.hidden && now - lastDraw >= 1000 / 60 - 2) {
lastDraw = now;
renderer.draw(now, resolution);
}
requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
});
}
function decode(src, onReady, onFail) {
const image = new Image();
image.decoding = 'async';
image.addEventListener('load', () => onReady(image), { once: true });
image.addEventListener('error', () => onFail(), { once: true });
image.src = src;
}
function loadScript(kind, onReady, onFail) {
const script = document.createElement('script');
script.async = true;
script.src = WATER_TEXTURE.scripts[kind];
script.addEventListener('load', () => {
const src = window.WATER_TEXTURE_DATA?.[kind];
if (src) decode(src, onReady, onFail);
else onFail();
}, { once: true });
script.addEventListener('error', () => onFail(), { once: true });
document.head.append(script);
}
function loadWaterTexture(onReady) {
const start = () => decode(
WATER_TEXTURE.avifProbe,
() => loadScript('avif', onReady, () => loadScript('webp', onReady, () => {})),
() => loadScript('webp', onReady, () => {}),
);
if (document.readyState === 'complete') start();
else window.addEventListener('load', start, { once: true });
}
return { startWater };
});
__define('js/gameplay/builder-character.js', function () {
const { CRANE_RIG } = __require('js/data/layout.js');
const { prefersReducedMotion } = __require('js/core/motion.js');
const ATLAS = 'assets/images/operator/';
const SHEETS = Object.freeze({
idle: { src: `${ATLAS}seated-idle.webp`, scale: 1, x: 0, y: 0 },
talk: { src: `${ATLAS}seated-talk.webp`, scale: 1, x: 0, y: 0 },
happy: { src: `${ATLAS}seated-happy.webp`, scale: 1, x: 0, y: 0 },
sad: { src: `${ATLAS}seated-sad.webp`, scale: 1, x: 0, y: 0 },
actions: { src: `${ATLAS}seated-actions.webp`, scale: 1, x: 0, y: 0 },
});
const BUILDER_FRAME_SOURCES = Object.values(SHEETS).map((sheet) => sheet.src);
const TALK_FRAMES = [1, 0, 2, 3, 0, 1, 2, 0, 3, 1, 0, 2];
const TALK_MS = [120, 90, 150, 110, 80, 130, 140, 90, 120, 100, 80, 160];
const POSES = {
idle: { sheet: 'idle', frames: [0, 1, 2, 1, 0], durations: [3200, 70, 90, 70, 1200] },
talk: { sheet: 'talk', frames: TALK_FRAMES, durations: TALK_MS },
cheer: { sheet: 'happy', frames: [0, 1, 2, 3, 1, 0], ms: 260, once: true },
worry: { sheet: 'sad', frames: [0, 1, 2, 1, 3], ms: 300, once: true },
point: { sheet: 'happy', frames: [0, 1, 3, 0], ms: 300, once: true },
pick: { sheet: 'actions', frames: [0], ms: 200 },
carry: { sheet: 'actions', frames: [1], ms: 200 },
drop: { sheet: 'actions', frames: [2], ms: 200 },
};
const REACTIONS = new Set(['talk', 'cheer', 'worry', 'point']);
const PHASE_POSES = Object.freeze({
loweringToPick: 'pick', grabbing: 'pick',
liftingTriangle: 'carry', carrying: 'carry', transportingDepth: 'carry', aligningWithBridge: 'carry',
loweringToPlace: 'drop', releasing: 'drop', returning: 'drop',
});
function createBuilderCharacter({ hostEl }) {
const { cabWindow } = CRANE_RIG;
const root = document.createElement('div');
root.className = 'builder';
root.hidden = true;
root.setAttribute('aria-hidden', 'true');
Object.assign(root.style, { left: `${cabWindow.left}px`, top: `${cabWindow.top}px`, width: `${cabWindow.width}px`, height: `${cabWindow.height}px` });
root.innerHTML = '<div class="builder__body"><div class="builder__frame is-on"></div></div>';
hostEl.appendChild(root);
const { cabin } = CRANE_RIG;
const cabFront = new Image();
cabFront.className = 'crane-cabin-front';
cabFront.src = cabin.frontSrc;
cabFront.alt = '';
cabFront.draggable = false;
Object.assign(cabFront.style, { left: `${cabin.left}px`, top: `${cabin.top}px`, width: `${cabin.width}px`, height: `${cabin.height}px` });
hostEl.appendChild(cabFront);
const beaconEl = hostEl.querySelector('.cab-beacon');
if (beaconEl) hostEl.appendChild(beaconEl);
const frameEl = root.querySelector('.builder__frame');
let shownKey = '';
let pose = 'idle';
let interval = 0;
let returnTimer = 0;
let index = 0;
let revision = 0;
let machinePose = 'idle';
function paint(layer, sheet, number) {
const fit = SHEETS[sheet];
layer.style.backgroundImage = `url("${fit.src}")`;
layer.style.backgroundPosition = `${(number % 2) * 100}% ${Math.floor(number / 2) * 100}%`;
layer.style.transform = `translate(${fit.x}%, ${fit.y}%) scale(${fit.scale})`;
}
function show(number) {
const sheet = POSES[pose].sheet;
const key = `${sheet}:${number}`;
if (key !== shownKey) {
shownKey = key;
paint(frameEl, sheet, number);
}
}
function advance() {
const definition = POSES[pose];
if (root.hidden || document.hidden || prefersReducedMotion() || definition.frames.length < 2) return;
interval = setTimeout(() => {
if (definition.once && index === definition.frames.length - 1) return;
index = (index + 1) % definition.frames.length;
show(definition.frames[index]);
advance();
}, definition.durations?.[index] ?? definition.ms);
}
function setPose(name, { thenIdleAfter = 0 } = {}) {
clearTimeout(interval);
clearTimeout(returnTimer);
interval = 0;
revision += 1;
pose = POSES[name] ? name : 'idle';
root.dataset.pose = pose;
index = 0;
show(POSES[pose].frames[0]);
advance();
if (thenIdleAfter) returnTimer = setTimeout(() => setPose(machinePose), thenIdleAfter);
}
document.addEventListener('visibilitychange', () => {
if (document.hidden) { clearTimeout(interval); interval = 0; }
else if (!root.hidden) setPose(machinePose);
});
return {
show() { root.hidden = false; setPose(machinePose); },
hide() { root.hidden = true; setPose('idle'); },
get cabCenter() { return { x: cabWindow.left + cabWindow.width / 2, y: cabWindow.top + cabWindow.height / 2 }; },
get bubbleAnchor() { return { x: CRANE_RIG.cabin.left + CRANE_RIG.cabin.width - 8, y: cabWindow.top + cabWindow.height * 0.34 }; },
setGameState(state) {
machinePose = PHASE_POSES[state.craneState] ?? 'idle';
if (!REACTIONS.has(pose) && machinePose !== pose) setPose(machinePose);
},
async talkUntil(finished) {
setPose('talk');
const token = revision;
try { await finished; } finally { if (token === revision) setPose(machinePose); }
},
cheer() { setPose('cheer', { thenIdleAfter: 2300 }); },
worry() { setPose('worry', { thenIdleAfter: 2100 }); },
point() { setPose('point', { thenIdleAfter: 1600 }); },
nod() {
root.classList.remove('is-nodding');
void root.offsetWidth;
root.classList.add('is-nodding');
setTimeout(() => root.classList.remove('is-nodding'), 700);
},
};
}
return { BUILDER_FRAME_SOURCES, createBuilderCharacter };
});
__define('js/learning/workshop-juice.js', function () {
const { prefersReducedMotion } = __require('js/core/motion.js');
const reduced = () => prefersReducedMotion();
const COLORS = ['#ffc83d', '#ffb000', '#2d69ad', '#ffffff', '#43c06b', '#ff7a3d', '#3aa6ff', '#ff5fa2'];
const SHAPES = ['ws-bit--paper', 'ws-bit--paper', 'ws-bit--dot', 'ws-bit--star'];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
function piece(host, x, y, { colors = COLORS, size = 1 } = {}) {
const el = document.createElement('i');
const shape = pick(SHAPES);
el.className = `ws-bit ${shape}`;
const w = (shape === 'ws-bit--paper' ? rand(9, 14) : rand(10, 16)) * size;
const h = (shape === 'ws-bit--paper' ? rand(15, 22) : w) * (shape === 'ws-bit--paper' ? size : 1);
el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;background:${pick(colors)}`;
host.appendChild(el);
return el;
}
function burst(overlayEl, [x, y], { count = 22, spread = 150, up = 0.55, colors, size = 1, duration = 950 } = {}) {
if (reduced() || !overlayEl) return;
for (let i = 0; i < count; i += 1) {
const el = piece(overlayEl, x, y, { colors, size });
const angle = -Math.PI / 2 + rand(-Math.PI, Math.PI) * (1 - up * 0.55);
const dist = spread * rand(0.45, 1.1);
const dx = Math.cos(angle) * dist;
const dy = Math.sin(angle) * dist;
const spin = rand(-540, 540);
const ms = duration * rand(0.75, 1.2);
el.animate([
{ transform: 'translate(-50%, -50%) scale(0.3) rotate(0deg)', opacity: 1 },
{ transform: `translate(calc(-50% + ${(dx * 0.85).toFixed(1)}px), calc(-50% + ${(dy * 0.85).toFixed(1)}px)) scale(1) rotate(${(spin * 0.5).toFixed(0)}deg)`, opacity: 1, offset: 0.35 },
{ transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${(dy + spread * 0.9).toFixed(1)}px)) scale(0.7) rotate(${spin.toFixed(0)}deg)`, opacity: 0 },
], { duration: ms, easing: 'cubic-bezier(0.15, 0.75, 0.35, 1)', fill: 'forwards' }).onfinish = () => el.remove();
}
}
function burstOn(overlayEl, el, options) {
if (!el || !overlayEl) return;
const o = overlayEl.getBoundingClientRect();
const k = o.width / overlayEl.offsetWidth || 1;
const r = el.getBoundingClientRect();
burst(overlayEl, [(r.left + r.width / 2 - o.left) / k, (r.top + r.height / 2 - o.top) / k], options);
}
function rain(overlayEl, { count = 70, width = overlayEl?.offsetWidth || 1560, fadeBy = 470, duration = 2200 } = {}) {
if (reduced() || !overlayEl) return;
for (let i = 0; i < count; i += 1) {
const x = rand(20, width - 20);
const el = piece(overlayEl, x, -30);
const drift = rand(-90, 90);
const spin = rand(-720, 720);
const delay = rand(0, 650);
el.style.opacity = '0';
el.animate([
{ transform: 'translate(-50%, 0) rotate(0deg)', opacity: 1 },
{ transform: `translate(calc(-50% + ${(drift * 0.6).toFixed(1)}px), ${(fadeBy * 0.7).toFixed(0)}px) rotate(${(spin * 0.7).toFixed(0)}deg)`, opacity: 1, offset: 0.7 },
{ transform: `translate(calc(-50% + ${drift.toFixed(1)}px), ${fadeBy}px) rotate(${spin.toFixed(0)}deg)`, opacity: 0 },
], { duration: duration * rand(0.8, 1.15), delay, easing: 'cubic-bezier(0.3, 0.1, 0.6, 1)', fill: 'forwards' }).onfinish = () => el.remove();
}
}
function squash(el, { amount = 1 } = {}) {
if (reduced() || !el?.animate) return;
const a = 0.1 * amount;
el.animate([
{ scale: '1 1' }, { scale: `${1 + a} ${1 - a}`, offset: 0.25 }, { scale: `${1 - a * 0.6} ${1 + a * 0.7}`, offset: 0.55 }, { scale: '1 1' },
], { duration: 420, easing: 'ease-out' });
}
function createStreak() {
let run = 0;
return {
hit() { run = Math.min(run + 1, 7); return 2 ** ((2 * (run - 1)) / 12); },
miss() { run = 0; },
get run() { return run; },
};
}
return { burst, burstOn, rain, squash, createStreak };
});
__define('js/screens/title-screen.js', function () {
const { wait, prefersReducedMotion } = __require('js/core/motion.js');
const { burst } = __require('js/learning/workshop-juice.js');
const TITLE = 'Bridge Builder';
const LOGO = 'assets/images/ui/title-logo-v2.webp';
const TITLE_IMAGES = ['assets/images/background/title-site.webp', LOGO, 'assets/images/ui/play-button-v2.webp', ...['wrench', 'radio', 'builder'].map((who) => `assets/images/crew/title/${who}.webp`)];
const CREW_DIR = 'assets/images/crew/title/';
const CAST = [
{ who: 'wrench', feet: [95, 880], width: 118, aspect: 2.124, foot: 0.479 },
{ who: 'radio', feet: [400, 885], width: 128, aspect: 1.909, foot: 0.44 },
{ who: 'builder', feet: [215, 1062], width: 217, aspect: 1.835, foot: 0.447 },
];
function createTitleScreen({ els, audio, voice, camera, builder, screenManager, startScreen }) {
let root = null;
function buildTitle() {
const element = document.createElement('div');
element.className = 'title-scene';
element.innerHTML = `
      <div class="title-scene__view">
        <img class="title-scene__art" src="${TITLE_IMAGES[0]}" alt="" draggable="false">
        <div class="title-scene__cast"></div>
      </div>
      <h1 class="title-mark" aria-label="${TITLE}">
        <img class="title-mark__logo" src="${LOGO}" alt="" draggable="false">
      </h1>
      <button type="button" class="start-button" aria-label="Play"></button>`;
const cast = element.querySelector('.title-scene__cast');
cast.innerHTML = CAST.map((c) => {
const [fx, fy] = c.feet;
const shadow = `<span class="title-scene__shadow" style="left:${fx - c.width * 0.42}px;top:${fy - c.width * 0.07}px;width:${c.width * 0.84}px;height:${c.width * 0.16}px"></span>`;
const body = `<img class="title-scene__crew title-scene__crew--${c.who}" src="${CREW_DIR}${c.who}.webp" alt="" draggable="false" style="left:${fx - c.foot * c.width}px;top:${fy - c.width * c.aspect}px;width:${c.width}px">`;
return shadow + body;
}).join('');
return element;
}
function stopCast() {}
return {
async enter() {
builder.show();
await camera.focus({ duration: 0 });
root = buildTitle();
root.classList.add('is-entering');
els.overlays.appendChild(root);
const button = root.querySelector('.start-button');
let pressed = false;
button.addEventListener('click', async () => {
if (pressed) return;
pressed = true;
audio.unlock();
audio.play('playStart');
audio.startMusic();
voice.unlock();
voice.prefetch();
button.classList.add('is-pressed');
const at = [button.offsetLeft, button.offsetTop];
burst(root, at, { count: 28, spread: 200, up: 0.75, size: 1.25, duration: 1050, colors: ['#ffc83d', '#ffb000', '#ffe27a', '#ffffff', '#2d69ad'] });
await wait(prefersReducedMotion() ? 0 : 420);
audio.play('whoosh');
root.classList.remove('is-entering');
void root.offsetWidth;
root.classList.add('is-pushing');
await wait(1100);
root.classList.add('is-leaving');
await wait(560);
stopCast();
root?.remove();
root = null;
screenManager.go(startScreen);
});
setTimeout(() => root?.classList.remove('is-entering'), 1400);
button.focus({ preventScroll: true });
},
async exit() {
if (!root) return;
root.classList.add('is-leaving');
await wait(400);
stopCast();
root?.remove();
root = null;
},
};
}
return { TITLE_IMAGES, createTitleScreen };
});
__define('js/learning/workshop-intro.js', function () {
const { wait, prefersReducedMotion } = __require('js/core/motion.js');
const INTRO_IMAGES = ['assets/images/huddle/scene.webp'];
const HUDDLE_MS = 5200;
const ARC_MS = 2600;
const BACK_MS = 2400;
const ON_TO_SITE_MS = 1900;
const pose = (y, tilt, roll, zoom, x = 0) => `perspective(1800px) translate(${x}px, ${y}px) rotateX(${tilt}deg) rotateZ(${roll}deg) scale(${zoom})`;
const EYE_LEVEL = pose(0, 0, 0, 1.05);
const RISING = pose(-150, 0, 0, 1.4, 2);
const OVERHEAD = pose(-257, 0, 0, 1.9, 4);
const BRIDGE = { x: 933, y: 168, zoom: 2.2 };
const ORIGIN = { x: 960, y: 0.72 * 1080 };
const AT_BRIDGE = pose(540 - ORIGIN.y - BRIDGE.zoom * (BRIDGE.y - ORIGIN.y), 0, 0, BRIDGE.zoom, 960 - ORIGIN.x - BRIDGE.zoom * (BRIDGE.x - ORIGIN.x));
const SPEAKERS = Object.freeze({
builder: { tip: { x: 1032, y: 196 }, tail: { at: 0.12, lean: -1, dx: -45 } },
left: { tip: { x: 360, y: 207 }, tail: { at: 0.5, lean: -1 } },
right: { tip: { x: 1455, y: 197 }, tail: { at: 0.5, lean: -1 } },
});
const bubbleAt = (who, zoom) => ({ anchor: atZoom(who.tip, zoom), tail: who.tail, className: 'speech-bubble--huddle', minTop: 8 });
const TALK_PUSH = { zoom: 1.06, ms: 14000 };
const atZoom = (p, zoom) => ({ x: Math.round(ORIGIN.x + zoom * (p.x - ORIGIN.x)), y: Math.round(ORIGIN.y + zoom * (p.y - ORIGIN.y)) });
function mountHuddle({ hostEl, beforeEl = null, audio, signal, className = '' }) {
const layer = document.createElement('div');
layer.className = `ws-intro ${className}`.trim();
layer.innerHTML = `
    <div class="ws-intro__rig">
      <img class="ws-intro__site" src="assets/images/huddle/scene.webp" alt="" draggable="false">
    </div>
    <button type="button" class="ws-intro__skip">Skip <span aria-hidden="true">›</span></button>`;
hostEl.insertBefore(layer, beforeEl);
const rig = layer.querySelector('.ws-intro__rig');
const skip = new AbortController();
const huddle = {
layer, rig, skipped: false,
signal: anySignal([signal, skip.signal]),
animations: [],
run(el, frames, options) {
const a = el.animate(frames, { fill: 'forwards', ...options });
huddle.animations.push(a);
return a.finished;
},
aborted: null,
cleanup() {
huddle.animations.forEach((a) => a.cancel());
layer.remove();
},
};
huddle.aborted = new Promise((_, reject) => huddle.signal.addEventListener('abort', () => reject(new DOMException('skip', 'AbortError')), { once: true }));
huddle.aborted.catch(() => {});
layer.querySelector('.ws-intro__skip').addEventListener('click', () => {
huddle.skipped = true;
audio?.play?.('uiTap');
skip.abort();
}, { once: true });
return huddle;
}
async function playWorkshopIntro({ hostEl, audio, signal, lines = [], say, hush, onOverhead }) {
const huddle = mountHuddle({ hostEl, audio, signal });
const { layer, rig, run } = huddle;
const both = huddle.signal;
const reduced = prefersReducedMotion();
let overhead = null;
try {
await wait(30, both);
layer.classList.add('is-on');
audio?.play?.('whoosh');
const talking = lines.length && say;
const push = reduced || talking ? null : rig.animate([{ transform: pose(0, 0, 0, 1) }, { transform: pose(0, 0, 0, TALK_PUSH.zoom) }],
{ duration: HUDDLE_MS, easing: 'ease-in-out', fill: 'forwards' });
if (push) huddle.animations.push(push);
const zoomNow = () => (push ? 1 + (TALK_PUSH.zoom - 1) * Math.min(1, (push.currentTime ?? 0) / push.effect.getTiming().duration) : 1);
if (talking) {
await Promise.race([wait(reduced ? 300 : 700, both), huddle.aborted]);
for (const { speaker, text } of lines) {
const who = SPEAKERS[speaker] ?? SPEAKERS.builder;
await Promise.race([say(text, { ...bubbleAt(who, zoomNow()), speaker: speaker === 'builder' ? 'builder' : 'crew' }), huddle.aborted]);
await Promise.race([wait(220, both), huddle.aborted]);
}
} else {
await wait(reduced ? 1600 : HUDDLE_MS, both);
}
if (!reduced) {
const from = pose(0, 0, 0, zoomNow());
push?.pause();
audio?.play?.('whoosh');
layer.classList.add('is-flying');
const arc = run(rig, [
{ transform: from, filter: 'blur(0px)' },
{ transform: RISING, filter: 'blur(0px)', offset: 0.45 },
{ transform: OVERHEAD, filter: 'blur(3px)' },
], { duration: ARC_MS, easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)' });
await Promise.race([wait(ARC_MS * 0.42, both), huddle.aborted]);
overhead = onOverhead?.({ settle: true });
layer.classList.add('is-leaving');
await Promise.race([arc, huddle.aborted]);
}
} catch (error) {
hush?.();
if (!huddle.skipped && signal?.aborted) {
huddle.cleanup();
throw error;
}
}
if (!overhead) {
layer.classList.add('is-leaving');
overhead = onOverhead?.({ settle: false });
}
await overhead;
huddle.cleanup();
}
async function playWorkshopOutro({ hostEl, beforeEl, tableEl, audio, signal, line, say, hush, onCovered, onSite }) {
const huddle = mountHuddle({ hostEl, beforeEl, audio, signal, className: 'ws-intro--outro' });
const { layer, rig, run } = huddle;
const both = huddle.signal;
const reduced = prefersReducedMotion();
let covered = null;
let sited = false;
const toSite = () => {
if (sited) return;
sited = true;
layer.classList.add('is-leaving');
onSite?.();
};
try {
rig.style.transform = reduced ? EYE_LEVEL : OVERHEAD;
await wait(30, both);
layer.classList.add('is-on');
if (!reduced) {
audio?.play?.('whoosh');
tableEl?.animate([{ transform: 'none', filter: 'none' }, { transform: 'scale(0.86)', filter: 'blur(4px)' }],
{ duration: 1200, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)', fill: 'forwards' });
const back = run(rig, [
{ transform: OVERHEAD, filter: 'blur(3px)' },
{ transform: RISING, filter: 'blur(0px)', offset: 0.55 },
{ transform: EYE_LEVEL, filter: 'blur(0px)' },
], { duration: BACK_MS, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)' });
await Promise.race([wait(1100, both), huddle.aborted]);
covered = onCovered?.();
await Promise.race([back, huddle.aborted]);
} else {
await wait(800, both);
covered = onCovered?.();
}
await covered;
const zoomNow = () => (reduced ? 1 : 1.05);
await Promise.race([wait(500, both), huddle.aborted]);
await Promise.race([say?.(line, { ...bubbleAt(SPEAKERS.builder, zoomNow()), speaker: 'builder' }), huddle.aborted]);
await Promise.race([wait(400, both), huddle.aborted]);
if (!reduced) {
audio?.play?.('whoosh');
layer.classList.add('is-flying');
const from = pose(0, 0, 0, zoomNow());
const push = run(rig, [
{ transform: from, filter: 'blur(0px)' },
{ transform: AT_BRIDGE, filter: 'blur(2px)' },
], { duration: ON_TO_SITE_MS, easing: 'cubic-bezier(0.55, 0, 0.7, 0.45)' });
await Promise.race([wait(ON_TO_SITE_MS * 0.4, both), huddle.aborted]);
toSite();
await Promise.race([push, huddle.aborted]);
}
} catch (error) {
if (!huddle.skipped && signal?.aborted) {
hush?.();
huddle.cleanup();
throw error;
}
hush?.();
}
if (!covered) covered = onCovered?.();
await covered;
toSite();
await wait(1100);
huddle.cleanup();
}
function anySignal(signals) {
const controller = new AbortController();
for (const s of signals) {
if (!s) continue;
if (s.aborted) { controller.abort(); break; }
s.addEventListener('abort', () => controller.abort(), { once: true });
}
return controller.signal;
}
return { INTRO_IMAGES, playWorkshopIntro, playWorkshopOutro };
});
__define('js/core/sprite-actor.js', function () {
const { prefersReducedMotion } = __require('js/core/motion.js');
function createSpriteActor({ hostEl, className = '', sheets, poses, start = 'idle', size, x, y, flip = false }) {
const el = document.createElement('div');
el.className = `sprite-actor ${className}`.trim();
el.setAttribute('aria-hidden', 'true');
Object.assign(el.style, { width: `${size}px`, height: `${size}px`, left: `${x}px`, top: `${y}px` });
if (flip) el.style.scale = '-1 1';
hostEl.appendChild(el);
let timer = 0;
let pose = '';
let step = 0;
let alive = true;
function paint(sheet, frame) {
el.style.backgroundImage = `url("${sheets[sheet]}")`;
el.style.backgroundPosition = `${(frame % 2) * 100}% ${Math.floor(frame / 2) * 100}%`;
}
function tick() {
if (!alive) return;
const p = poses[pose];
paint(p.sheet, p.frames[step % p.frames.length]);
const ms = p.durations ? p.durations[step % p.durations.length] : (p.ms ?? 160);
step += 1;
if (p.once && step >= p.frames.length) {
timer = setTimeout(() => play(p.next ?? start), ms);
return;
}
timer = setTimeout(tick, ms);
}
function play(name) {
if (!alive || !poses[name]) return;
clearTimeout(timer);
pose = name;
step = 0;
if (prefersReducedMotion()) {
paint(poses[name].sheet, poses[name].frames[0]);
return;
}
tick();
}
play(start);
return {
el,
play,
get pose() { return pose; },
moveTo(nx, ny, ms) {
el.style.transition = `left ${ms}ms linear, top ${ms}ms linear`;
el.style.left = `${nx}px`;
el.style.top = `${ny}px`;
},
face(left) { el.style.scale = left ? '-1 1' : ''; },
destroy() {
alive = false;
clearTimeout(timer);
el.remove();
},
};
}
function castSources(cast) {
return Object.values(cast).flatMap((member) => Object.values(member.sheets));
}
return { createSpriteActor, castSources };
});
__define('js/gameplay/site-crew.js', function () {
const { createSpriteActor } = __require('js/core/sprite-actor.js');
const { wait, prefersReducedMotion } = __require('js/core/motion.js');
const { BRIDGE_LAYOUT: BRIDGE_GEOMETRY } = __require('js/data/layout.js');
const C = 'assets/images/crew/site/';
const EXT = '.webp';
const CELL = 88;
const FEET = 0.973;
const GROUND = BRIDGE_GEOMETRY.deckY - 7;
const SPEED = 300;
const POSTS = Object.freeze({ welder: 380, wrench: 1540 });
const QUAYS = Object.freeze({ welder: BRIDGE_GEOMETRY.spanLeft - 80, wrench: BRIDGE_GEOMETRY.spanRight + 80 });
const TORCH = Object.freeze([0.793, 0.77]);
const JAW = Object.freeze([0.05, 0.54]);
const SHADOW_X = 0.5;
const WORKERS = Object.freeze({
welder: {
sheets: { walk: `${C}welder-walk${EXT}`, work: `${C}welder-work${EXT}` },
faces: { walk: 'right', work: 'right' },
poses: {
stand: { sheet: 'walk', frames: [1], ms: 1000 },
walk: { sheet: 'walk', frames: [0, 1, 2, 3], ms: 110 },
kneel: { sheet: 'work', frames: [0], ms: 1000 },
weld: { sheet: 'work', frames: [1, 2], durations: [340, 280] },
done: { sheet: 'work', frames: [3], ms: 1000 },
},
},
wrench: {
sheets: { walk: `${C}wrench-walk${EXT}`, work: `${C}wrench-work${EXT}` },
faces: { walk: 'right', work: 'left' },
poses: {
stand: { sheet: 'walk', frames: [2], ms: 1000 },
walk: { sheet: 'walk', frames: [0, 1, 2, 3], ms: 110 },
turn: { sheet: 'work', frames: [0, 1, 2, 1], durations: [200, 200, 240, 200] },
done: { sheet: 'work', frames: [3], ms: 1000 },
},
},
});
const CREW_IMAGES = Object.values(WORKERS).flatMap((w) => Object.values(w.sheets));
function createSiteCrew({ layerEl, fx, audio }) {
const crew = {};
let onDuty = false;
function make(who, at = POSTS[who]) {
const spec = WORKERS[who];
const shadow = document.createElement('div');
shadow.className = 'site-worker-shadow';
Object.assign(shadow.style, { left: `${at}px`, top: `${GROUND}px` });
layerEl.appendChild(shadow);
const actor = createSpriteActor({
hostEl: layerEl, className: `site-worker site-worker--${who}`, sheets: spec.sheets, poses: spec.poses,
start: 'stand', size: CELL, x: at - CELL / 2, y: GROUND - FEET * CELL,
});
return { who, spec, actor, shadow, x: at - CELL / 2, trip: 0 };
}
function arrive() {
if (!onDuty) return;
for (const who of Object.keys(WORKERS)) {
if (crew[who]) { crew[who].trip += 1; continue; }
crew[who] = make(who, QUAYS[who]);
for (const el of [crew[who].actor.el, crew[who].shadow]) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
}
}
async function leave(worker, signal) {
const trip = ++worker.trip;
await walkTo(worker, QUAYS[worker.who] - CELL / 2, signal);
if (worker.trip !== trip || crew[worker.who] !== worker) return;
const fades = [worker.actor.el, worker.shadow].map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished);
await Promise.all(fades).catch(() => {});
if (worker.trip !== trip || crew[worker.who] !== worker) return;
worker.actor.destroy();
worker.shadow.remove();
delete crew[worker.who];
}
function moveCell(worker, x, ms) {
const sx = `${(x + SHADOW_X * CELL).toFixed(1)}px`;
if (!ms) {
worker.actor.el.style.transition = 'none';
worker.actor.el.style.left = `${x}px`;
worker.shadow.style.transition = 'none';
worker.shadow.style.left = sx;
return;
}
worker.actor.moveTo(x, GROUND - FEET * CELL, ms);
worker.shadow.style.transition = `left ${ms}ms linear`;
worker.shadow.style.left = sx;
}
function pose(worker, name, { left }) {
const sheet = worker.spec.poses[name].sheet;
worker.actor.face((worker.spec.faces[sheet] === 'left') !== left);
worker.actor.play(name);
}
async function walkTo(worker, x, signal) {
const from = parseFloat(getComputedStyle(worker.actor.el).left) || worker.x;
const distance = Math.abs(x - from);
worker.x = x;
if (prefersReducedMotion() || distance < 2) {
moveCell(worker, x, 0);
return;
}
pose(worker, 'walk', { left: x < from });
const ms = (distance / SPEED) * 1000;
moveCell(worker, x, ms);
await wait(ms, signal);
}
async function weld(worker, [fx0, fy0], [ax, ay], passes, signal) {
const tipY = GROUND - (FEET - TORCH[1]) * CELL;
const t = Math.max(0, Math.min(1, (fy0 - tipY) / Math.max(1, fy0 - ay)));
const seamX = fx0 + (ax - fx0) * t;
await walkTo(worker, seamX + 1 - TORCH[0] * CELL, signal);
pose(worker, 'kneel', { left: false });
await wait(380, signal);
const good = passes > 1;
for (let i = 0; i < passes; i += 1) {
const ms = good ? 1150 : 720;
pose(worker, 'weld', { left: false });
fx.arc?.(seamX, tipY, { ms, sputter: !good });
audio.play('weld', { duration: ms / 1000, sputter: !good });
await wait(ms, signal);
pose(worker, 'kneel', { left: false });
await wait(good ? 240 : 420, signal);
}
if (good) {
pose(worker, 'done', { left: false });
await wait(650, signal);
}
}
async function tighten(worker, [rx, ry], [ax, ay], turns, signal) {
const jawY = GROUND - (FEET - JAW[1]) * CELL;
const t = Math.max(0, Math.min(1, (ry - jawY) / Math.max(1, ry - ay)));
const beamX = rx + (ax - rx) * t;
const left = beamX + 3 - JAW[0] * CELL;
await walkTo(worker, left, signal);
pose(worker, 'turn', { left: true });
await wait(turns * 840, signal);
pose(worker, 'done', { left: true });
audio.play('bolt');
await wait(260, signal);
}
return {
show() {
onDuty = true;
},
hide() {
onDuty = false;
for (const who of Object.keys(crew)) {
crew[who].actor.destroy();
crew[who].shadow.remove();
delete crew[who];
}
},
async fit(corners, { hits = 2, signal } = {}) {
arrive();
if (!crew.welder || !crew.wrench) return;
const feet = [...corners].sort((a, b) => b[1] - a[1]).slice(0, 2).sort((a, b) => a[0] - b[0]);
const apex = corners.find((p) => !feet.includes(p)) ?? corners[0];
await Promise.all([
weld(crew.welder, feet[0], apex, hits, signal),
tighten(crew.wrench, feet[1], apex, Math.max(1, hits - 1), signal),
]);
},
async toPosts({ signal } = {}) {
await Promise.all(Object.values(crew).map((worker) => leave(worker, signal)));
},
async clearDeck({ signal } = {}) {
await Promise.all(Object.values(crew).map(async (worker) => {
worker.trip += 1;
await walkTo(worker, QUAYS[worker.who] - CELL / 2, signal);
pose(worker, 'stand', { left: worker.who === 'wrench' });
}));
},
};
}
return { CREW_IMAGES, createSiteCrew };
});
__define('js/gameplay/placement-controller.js', function () {
const { CRANE_LAYOUT, BRIDGE_LAYOUT } = __require('js/data/layout.js');
function bridgeSeatTarget(carried, spotX, scale) {
const centroidFromGrab = (carried.centroid[0] - carried.grabX * carried.width) * scale;
const baseBelowClawTop = (CRANE_LAYOUT.gripOffsetY - carried.grabY + 2 + carried.baseOffset) * scale;
return { x: spotX - centroidFromGrab, y: BRIDGE_LAYOUT.deckY - baseBelowClawTop };
}
return { bridgeSeatTarget };
});
__define('js/screens/story-screens.js', function () {
const CAB_ZOOM = 2.1;
async function zoomToCab({ camera, builder, signal, duration = 1300 }) {
const { x, y } = builder.cabCenter;
await camera.focus({ x, y, scale: CAB_ZOOM, duration, signal });
const anchor = camera.project(builder.bubbleAnchor.x, builder.bubbleAnchor.y);
return { x: anchor.x + 16, y: anchor.y };
}
return { zoomToCab };
});
__define('js/learning/learning-content.js', function () {
const LEARNING_COPY = Object.freeze({
workshopTitle: 'Triangles',
beaver: {
enter: "Let's explore triangles!",
leave: "You're ready!",
wrapUp: "The plan is ready. Now let's build the bridge!",
},
huddle: Object.freeze([
Object.freeze({ speaker: 'builder', text: "Here's the plan for our bridge, team." }),
Object.freeze({ speaker: 'left', text: "Wow, it's full of triangles!" }),
Object.freeze({ speaker: 'right', text: 'Are all the triangles the same?' }),
Object.freeze({ speaker: 'builder', text: "No! Let's study them on the blueprint." }),
]),
check: 'Check',
continue: 'Continue',
praise: Object.freeze(['Great job!', 'Amazing work!']),
feedback: Object.freeze({
correct: "That's correct!",
retry: 'Not quite. Try again.',
assist: 'Let me show you.',
lengths: 'Not quite. Look at the three lengths again.',
angles: 'Not quite. Compare each angle with 90°.',
both: 'Not quite. Check its sides and angles again.',
}),
});
const SHAPE_NAMES = Object.freeze({
scalene: 'Scalene Triangle', isosceles: 'Isosceles Triangle', equilateral: 'Equilateral Triangle',
acute: 'Acute-Angled Triangle', right: 'Right-Angled Triangle', obtuse: 'Obtuse-Angled Triangle',
});
const SHAPE_TAGS = Object.freeze({
scalene: 'Scalene', isosceles: 'Isosceles', equilateral: 'Equilateral',
acute: 'Acute-Angled', right: 'Right-Angled', obtuse: 'Obtuse-Angled',
});
const SCALENE_546 = Object.freeze({ sides: [5, 6, 4] });
const EQUILATERAL_5 = Object.freeze({ angles: [60, 60, 60], base: 5 });
const RIGHT_ISOSCELES = Object.freeze({ pts: [[0, 5], [0, 0], [5, 0]] });
const LEARNING_SCREENS = Object.freeze([
{ id: 'L01', kind: 'draw', triangle: { sides: [5, 6, 5] }, fresh: true,
narration: 'This is a triangle.' },
{ id: 'L02', kind: 'count', triangle: { sides: [5, 6, 5] }, keep: true,
narration: 'A closed shape with 3 straight sides is called a triangle.', focus: '3 straight sides' },
{ id: 'L03', kind: 'types', layout: 'wide',
figures: [SCALENE_546, { sides: [5.6, 3.6, 5.6] }, { sides: [4.6, 4.6, 4.6] }],
next: { triangle: SCALENE_546, layout: 'center', zoom: 1.2 },
narration: "Triangles can be of different types. Let's explore them!" },
{ id: 'L04', kind: 'measureSides', zoom: 1.2, triangle: SCALENE_546, keep: true,
narration: "Let's measure the sides of this triangle.", focus: 'measure the sides' },
{ id: 'L05', kind: 'question', triangle: SCALENE_546, keep: true, layout: 'stack',
show: { sideLabels: true },
question: {
prompt: 'What do you notice about the sides?',
options: ['All three are different', 'Two sides are equal', 'All three are equal'],
correct: 'All three are different',
reinforce: 'sides',
right: "That's correct! All three sides are different.",
wrong: LEARNING_COPY.feedback.lengths,
} },
{ id: 'L06', kind: 'discover', triangle: SCALENE_546, keep: true,
show: { sideLabels: true }, tones: ['orange', 'green', 'purple'],
badge: SHAPE_NAMES.scalene, tone: 'scalene', cues: { highlight: 'three unequal sides', name: 'scalene triangle' },
narration: 'A triangle with three unequal sides is called a scalene triangle.', focus: 'scalene' },
{ id: 'L07', kind: 'drag', triangle: SCALENE_546, keep: true, goal: 'isosceles', hintVertex: 0,
show: { sideLabels: true, ticks: true },
narration: 'What if two sides of this triangle were equal?', instruction: 'Drag any vertex to make two sides equal.',
success: { narration: 'Great job! Now two sides are equal.', praise: 'Great job!' },
assisted: { explain: 'I moved this vertex until two sides had the same length.', narration: 'Now two sides are equal.' } },
{ id: 'L08', kind: 'discover', triangle: { sides: [5, 6, 5] }, keep: true, requires: 'isosceles',
show: { sideLabels: true, ticks: true }, highlightEqual: true,
badge: SHAPE_NAMES.isosceles, tone: 'isosceles', cues: { highlight: 'exactly two equal sides', name: 'isosceles triangle' },
narration: 'A triangle with exactly two equal sides is called an isosceles triangle.', focus: 'exactly two' },
{ id: 'L09', kind: 'drag', triangle: { pts: [[2.65, 4.24], [0, 0], [5.3, 0]] }, keep: true, requires: 'isosceles', goal: 'equilateral', hintVertex: 0,
show: { sideLabels: true, ticks: true },
narration: ['What if all three sides of the triangle were equal?', "Let's find out."],
instruction: 'Drag a vertex to make all three sides equal.',
success: { narration: 'Amazing work! All three sides are equal.', praise: 'Amazing work!' },
assisted: { explain: 'I moved this vertex until all three sides had the same length.', narration: 'Now all three sides are equal.' } },
{ id: 'L10', kind: 'discover', triangle: { sides: [5, 5, 5] }, keep: true, requires: 'equilateral',
show: { sideLabels: true, ticks: true }, highlightEqual: true,
badge: SHAPE_NAMES.equilateral, tone: 'equilateral', cues: { highlight: 'all three sides equal', name: 'equilateral triangle' },
narration: 'A triangle with all three sides equal is called an equilateral triangle.', focus: 'all three sides equal' },
{ id: 'R01', kind: 'recall', layout: 'wide', by: 'sides',
figures: [
{ spec: { sides: [5, 6, 4] }, name: SHAPE_TAGS.scalene, tone: 'scalene', cue: 'scalene' },
{ spec: { sides: [5, 6, 5] }, name: SHAPE_TAGS.isosceles, tone: 'isosceles', cue: 'isosceles' },
{ spec: { sides: [5, 5, 5] }, name: SHAPE_TAGS.equilateral, tone: 'equilateral', cue: 'equilateral' },
],
narration: 'Based on the lengths of its sides, a triangle can be scalene, isosceles or equilateral.' },
{ id: 'CFU01', kind: 'sort',
narration: 'Sort the triangles.',
cards: [
{ id: 'A', spec: { sides: [5, 7, 5] }, answer: 'isosceles' },
{ id: 'B', spec: { sides: [3, 5, 6] }, answer: 'scalene' },
{ id: 'C', spec: { sides: [6, 6, 6] }, answer: 'equilateral' },
{ id: 'D', spec: { sides: [6, 4, 6] }, answer: 'isosceles' },
],
bins: [{ id: 'scalene', label: SHAPE_TAGS.scalene }, { id: 'isosceles', label: SHAPE_TAGS.isosceles }, { id: 'equilateral', label: SHAPE_TAGS.equilateral }],
wrong: LEARNING_COPY.feedback.lengths,
success: 'Great job! You sorted all the triangles.' },
{ id: 'CFU02', kind: 'drag', triangle: SCALENE_546, fresh: true, goal: 'isosceles', hintVertex: 0, hintAfterMs: 20000,
show: { sideLabels: true, ticks: true },
narration: 'Drag any vertex to make this an isosceles triangle.',
success: { badge: SHAPE_NAMES.isosceles, tone: 'isosceles', narration: 'Great! This triangle is isosceles.', highlightEqual: true, name: 'isosceles' },
assisted: { explain: 'I moved this vertex until two sides had the same length.', narration: 'Two equal sides make it isosceles.' } },
{ id: 'T01', kind: 'bridgeAngles', layout: 'wide',
figures: [{ spec: EQUILATERAL_5 }, { spec: { sides: [3.5, 6.5, 4] } }, { spec: { pts: [[0, 4], [0, 0], [4, 0]] } }],
next: { triangle: EQUILATERAL_5, layout: 'center', zoom: 1.2 },
narration: ['We learnt about the types of triangles based on their sides.', 'But what about their angles?'] },
{ id: 'L11', kind: 'measureAngles', zoom: 1.2, triangle: EQUILATERAL_5, keep: true, questionMarks: true,
narration: "Let's measure them." },
{ id: 'L12', kind: 'question', triangle: EQUILATERAL_5, keep: true, layout: 'stack',
show: { angleArcs: true, angleLabels: true },
question: {
prompt: 'What do you notice about the angles?',
options: ['All are acute angles', 'One angle is right angle', 'One angle is obtuse angle'],
correct: 'All are acute angles',
reinforce: 'angles',
right: LEARNING_COPY.feedback.correct,
wrong: LEARNING_COPY.feedback.angles,
} },
{ id: 'L13', kind: 'compare90', triangle: EQUILATERAL_5, keep: true,
show: { angleArcs: true, angleLabels: true },
narration: 'All three angles are less than 90°. So they are acute angles.', focus: 'less than 90°' },
{ id: 'L14', kind: 'discover', triangle: EQUILATERAL_5, keep: true, requires: 'acute',
show: { angleArcs: true, angleLabels: true }, highlightAngles: [0, 1, 2],
badge: SHAPE_NAMES.acute, tone: 'acute', cues: { highlight: '3 acute angles', name: 'acute-angled triangle' },
narration: 'A triangle which has 3 acute angles is called an acute-angled triangle.', focus: 'acute-angled' },
{ id: 'L15', kind: 'drag', triangle: EQUILATERAL_5, keep: true, requires: 'acute', goal: 'right', hintVertex: 0,
show: { angleArcs: true, angleLabels: true, square: true },
narration: 'Can you make one angle exactly 90°?', instruction: 'Drag a vertex; angles change live.',
success: { narration: 'Great job! You made a 90° angle.', praise: 'Great job!' },
assisted: { explain: 'I moved this vertex until one corner became a square corner.', narration: 'Now one angle is 90°.' } },
{ id: 'L16', kind: 'discover', triangle: { angles: [55, 90, 35], base: 5 }, keep: true, requires: 'right',
show: { angleArcs: true, angleLabels: true, square: true }, highlightAngles: 'right',
badge: SHAPE_NAMES.right, tone: 'right', cues: { highlight: 'one angle equal to 90°', name: 'right-angled triangle' },
narration: 'A triangle with one angle equal to 90° is called a right-angled triangle.', focus: 'right-angled' },
{ id: 'L17', kind: 'drag', triangle: { angles: [55, 90, 35], base: 5 }, keep: true, requires: 'right', goal: 'obtuse', hintVertex: 0,
show: { angleArcs: true, angleLabels: true, square: true },
narration: 'What if one of the angles was obtuse?', instruction: 'Drag any vertex to make any angle obtuse.',
success: { narration: 'Great job! That angle is greater than 90°.', praise: 'Great job!' },
assisted: { explain: 'I moved this vertex until one corner opened wider than 90°.', narration: 'Now one angle is greater than 90°.' } },
{ id: 'L18', kind: 'discover', triangle: { angles: [110, 40, 30], base: 7 }, keep: true, requires: 'obtuse',
show: { angleArcs: true, angleLabels: true }, highlightAngles: 'obtuse',
badge: SHAPE_NAMES.obtuse, tone: 'obtuse', cues: { highlight: 'greater than 90°', name: 'obtuse-angled triangle' },
narration: 'A triangle with one angle greater than 90° is called an obtuse-angled triangle.', focus: 'greater than 90°' },
{ id: 'R02', kind: 'recall', layout: 'wide', by: 'angles',
figures: [
{ spec: { angles: [65, 70, 45], base: 5 }, name: SHAPE_TAGS.acute, tone: 'acute', cue: 'acute-angled' },
{ spec: { angles: [60, 90, 30], base: 4 }, name: SHAPE_TAGS.right, tone: 'right', cue: 'right-angled' },
{ spec: { angles: [110, 40, 30], base: 6 }, name: SHAPE_TAGS.obtuse, tone: 'obtuse', cue: 'obtuse-angled' },
],
narration: 'Based on its angles, a triangle can be acute-angled, right-angled or obtuse-angled.' },
{ id: 'CFU03', kind: 'multi',
narration: 'Which of these are acute-angled triangles?',
cards: [
{ id: 'A', spec: { angles: [60, 50, 70], base: 5 } },
{ id: 'B', spec: { angles: [90, 40, 50], base: 6 } },
{ id: 'C', spec: { angles: [100, 40, 40], base: 6 } },
{ id: 'D', spec: { angles: [60, 60, 60], base: 5 } },
],
correct: ['A', 'D'],
wrong: 'Not quite. An acute-angled triangle has all three angles less than 90°.',
success: "That's correct! These two have only acute angles." },
{ id: 'CFU04', kind: 'drag', triangle: { angles: [70, 60, 50], base: 5.6 }, fresh: true, goal: 'right', hintVertex: 0, hintAfterMs: 20000,
show: { angleArcs: true, angleLabels: true, square: true },
narration: 'Drag any vertex to make this a right-angled triangle.',
success: { badge: SHAPE_NAMES.right, tone: 'right', narration: "That's correct! A triangle with one 90° angle is a right-angled triangle.", highlightAngles: 'right', name: 'right-angled triangle' },
assisted: { explain: 'I moved this vertex until one corner became a square corner.', narration: 'One 90° angle makes it right-angled.' } },
{ id: 'L19', kind: 'classify', triangle: RIGHT_ISOSCELES, fresh: true, layout: 'classic', step: 'sides',
show: { sideLabels: true, ticks: true },
question: {
prompt: 'What type of triangle is this by its sides?',
options: ['Scalene', 'Isosceles', 'Equilateral'],
correct: 'Isosceles',
reinforce: 'equalSides',
right: "That's correct! Two sides are equal.",
wrong: LEARNING_COPY.feedback.lengths,
} },
{ id: 'L20', kind: 'classify', triangle: RIGHT_ISOSCELES, keep: true, layout: 'classic', step: 'angles',
show: { sideLabels: true, ticks: true, angleLabels: true, angleArcs: true, square: true },
question: {
prompt: 'What type is this triangle by its angles?',
options: ['Acute-Angled', 'Right-Angled', 'Obtuse-Angled'],
correct: 'Right-Angled',
reinforce: 'rightAngle',
right: "That's correct! One angle is 90°.",
wrong: LEARNING_COPY.feedback.angles,
} },
{ id: 'L21', kind: 'dualTags', layout: 'center', triangle: RIGHT_ISOSCELES, keep: true,
show: { sideLabels: true, ticks: true, angleLabels: true, angleArcs: true, square: true },
tags: [{ text: SHAPE_TAGS.isosceles, tone: 'isosceles', by: 'sides' }, { text: SHAPE_TAGS.right, tone: 'right', by: 'angles' }],
cues: { sides: 'isosceles', angles: 'right-angled' },
narration: 'This triangle is both isosceles and right-angled.', focus: 'both' },
{ id: 'L22', kind: 'dualTags', layout: 'center', triangle: RIGHT_ISOSCELES, keep: true,
show: { sideLabels: true, ticks: true, angleLabels: true, angleArcs: true, square: true },
tags: [{ text: SHAPE_TAGS.isosceles, tone: 'isosceles', by: 'sides' }, { text: SHAPE_TAGS.right, tone: 'right', by: 'angles' }],
cues: { sides: 'sides', angles: 'angles' },
narration: 'So a triangle can be classified by both its sides and its angles.', focus: 'both its sides and its angles' },
{ id: 'CFU05', kind: 'classify', triangle: { sides: [4, 7.5, 5.1] }, fresh: true, layout: 'classic', step: 'both',
show: { sideLabels: true },
narration: 'Classify the triangle.',
questions: [
{ prompt: 'What type of triangle is this by its sides?', options: ['Scalene', 'Isosceles', 'Equilateral'], correct: 'Scalene', reinforce: 'sides', right: LEARNING_COPY.feedback.correct, wrong: LEARNING_COPY.feedback.lengths },
{ prompt: 'What type is this triangle by its angles?', options: ['Acute-Angled', 'Right-Angled', 'Obtuse-Angled'], correct: 'Obtuse-Angled', reinforce: 'obtuseAngle', right: LEARNING_COPY.feedback.correct, wrong: LEARNING_COPY.feedback.angles, reveal: { angleLabels: true, angleArcs: true } },
],
tags: [{ text: SHAPE_TAGS.scalene, tone: 'scalene', by: 'sides' }, { text: SHAPE_TAGS.obtuse, tone: 'obtuse', by: 'angles' }],
success: { narration: 'Correct! This triangle is scalene and obtuse-angled.', cues: { sides: 'scalene', angles: 'obtuse-angled' } } },
{ id: 'CFU06', kind: 'label',
narration: 'Label each triangle by its sides and its angles.',
shapes: [
{ id: 'P', spec: { pts: [[0, 3], [0, 0], [4, 0]] }, answers: ['scalene', 'right'] },
{ id: 'Q', spec: { angles: [120, 30, 30], base: 6.9 }, answers: ['isosceles', 'obtuse'] },
],
tags: [
{ id: 'scalene', text: SHAPE_TAGS.scalene, by: 'sides' },
{ id: 'isosceles', text: SHAPE_TAGS.isosceles, by: 'sides' },
{ id: 'right', text: SHAPE_TAGS.right, by: 'angles' },
{ id: 'obtuse', text: SHAPE_TAGS.obtuse, by: 'angles' },
],
wrong: LEARNING_COPY.feedback.both,
success: { narration: 'You can classify triangles by sides and angles!', praise: 'Great job!' } },
{ id: 'RECAP', kind: 'recap',
narration: "Let's summarise what we learned.",
items: [
{ name: 'Scalene', tone: 'scalene', text: 'All sides are different.', spec: { sides: [5, 6, 4] }, labels: 'sides' },
{ name: 'Isosceles', tone: 'isosceles', text: 'Two sides are equal.', spec: { sides: [5, 6, 5] }, labels: 'sides' },
{ name: 'Equilateral', tone: 'equilateral', text: 'All three sides are equal.', spec: { sides: [5, 5, 5] }, labels: 'sides' },
{ name: 'Acute-angled', tone: 'acute', text: 'All angles are less than 90°.', spec: { angles: [65, 70, 45], base: 5 }, labels: 'angles' },
{ name: 'Right-angled', tone: 'right', text: 'One angle is 90°.', spec: { angles: [60, 90, 30], base: 4 }, labels: 'angles' },
{ name: 'Obtuse-angled', tone: 'obtuse', text: 'One angle is greater than 90°.', spec: { angles: [120, 30, 30], base: 6 }, labels: 'angles' },
],
closing: 'A triangle can be classified by both its sides and its angles.' },
{ id: 'SUMMARY', kind: 'handoff',
narration: ['Bridges are built from triangle frames.', "Now you know them all. Let's build the bridge!"],
cta: 'Build the bridge' },
]);
const SPOKEN_LINES = Object.freeze((() => {
const out = [];
const add = (t) => {
if (Array.isArray(t)) { t.forEach(add); return; }
if (typeof t === 'string' && t.trim()) out.push(t.replace(/\s+/g, ' ').trim());
};
for (const s of LEARNING_SCREENS) {
add(s.narration); add(s.instruction);
for (const q of [s.question, ...(s.questions ?? [])].filter(Boolean)) { add(q.prompt); add(q.right); add(q.wrong); }
if (typeof s.success === 'string') add(s.success); else add(s.success?.narration);
add(s.assisted?.explain); add(s.assisted?.narration); add(s.wrong);
add((s.items ?? []).map((item) => `${item.name}. ${item.text}`)); add(s.closing);
}
add(Object.values(LEARNING_COPY.feedback));
add(LEARNING_COPY.beaver.enter); add(LEARNING_COPY.beaver.leave); add(LEARNING_COPY.beaver.wrapUp);
return [...new Set(out)];
})());
return { LEARNING_COPY, SHAPE_NAMES, SHAPE_TAGS, LEARNING_SCREENS, SPOKEN_LINES };
});
__define('js/screens/hook-screen.js', function () {
const { createSequenceScope, wait, isAbortError } = __require('js/core/motion.js');
const { bridgeSeatTarget } = __require('js/gameplay/placement-controller.js');
const { zoomToCab } = __require('js/screens/story-screens.js');
const { LEARNING_COPY } = __require('js/learning/learning-content.js');
const HOOK_COPY = Object.freeze({
framesLine: "I have all these triangular frames, but I can't remember which ones go where!",
learnFirst: 'We must identify them! But to do that we need to learn about triangles first.',
});
const TRY_PILE_INDEX = 1;
const TRY_TARGET_X = 960;
function createHookScreen({ audio, camera, crane, claw, triangles, bridge, feedback, builder, crew, fx, screenManager, nextScreen = 'learning', sayFramesLine = false }) {
const scope = createSequenceScope();
async function say(text) {
const anchor = await zoomToCab({ camera, builder, signal: scope.signal, duration: 1000 }).catch(() => null);
const line = feedback.showBubble(text, { anchor });
await line.finished;
await feedback.hideBubble();
}
async function tryAFrame() {
const item = triangles.pileItems()[TRY_PILE_INDEX];
if (!item) return;
const grab = { x: item.homeCenterX - item.width / 2 + item.grabX * item.width, y: item.baseY - item.baseOffset + item.grabY };
bridge.showDemoSpots?.();
await crane.glideTo(grab.x, { signal: scope.signal });
await crane.pickUp({ ...item, id: 'hook', grabStageX: grab.x, grabStageY: grab.y }, { signal: scope.signal });
builder.nod();
await wait(300, scope.signal);
const released = await crane.transportToBridge((scale) => bridgeSeatTarget(item, TRY_TARGET_X, scale), { signal: scope.signal });
if (!released) return;
triangles.placeInWorld(item, released.left, released.top, released.scale);
await triangles.seat(item);
bridge.hideDemoSpots?.();
const corners = item.localVertices.map(([x, y]) => [released.left + x * released.scale, released.top + y * released.scale]);
await crew?.fit(corners, { hits: 1, signal: scope.signal });
crew?.clearDeck({ signal: scope.signal }).catch(() => {});
audio.play('incorrect');
setTimeout(() => audio.play('wahwah'), 350);
builder.worry();
crane.alarm(true);
await triangles.rejectShake(item);
camera.shake(7, 340);
await claw.react();
await crane.liftAway({ signal: scope.signal });
const homeTrip = crane.returnHome({ signal: scope.signal }).catch(() => {});
await wait(300, scope.signal);
const falling = triangles.dropIntoWater(item);
setTimeout(() => fx.splash(TRY_TARGET_X, 760), 760);
await falling;
crane.alarm(false);
crew?.toPosts({ signal: scope.signal }).catch(() => {});
await homeTrip;
}
async function run() {
try {
camera.reset(600).catch(() => {});
builder.show();
crew?.show();
triangles.showIntroPile();
triangles.enterPlatform?.();
await wait(700, scope.signal);
await tryAFrame();
if (sayFramesLine) await say(HOOK_COPY.framesLine);
await camera.focus({ x: 960, y: 880, scale: 1.12, pull: 0.5, duration: 1100, signal: scope.signal }).catch(() => {});
builder.point();
await triangles.focusPulseSequence(scope.signal).catch(() => {});
await wait(300, scope.signal);
await say(HOOK_COPY.learnFirst);
await wait(250, scope.signal);
await say(LEARNING_COPY.beaver.enter);
await camera.reset(800, scope.signal).catch(() => {});
if (screenManager.currentName === 'hook') screenManager.go(nextScreen);
} catch (error) {
if (!isAbortError(error)) console.error('[hook]', error);
}
}
return {
async enter() { run(); },
async exit() {
scope.cancel();
bridge.hideDemoSpots?.();
crane.alarm(false);
crane.discardCargo();
crew?.hide();
crew?.show();
await feedback.hideBubble();
},
};
}
return { createHookScreen };
});
__define('js/learning/workshop-board.js', function () {
const { LEARNING_COPY } = __require('js/learning/learning-content.js');
const { revealWords } = __require('js/gameplay/feedback-controller.js');
const { playClassAnimation, wait, prefersReducedMotion } = __require('js/core/motion.js');
const { VO_WORD_TIMES } = __require('js/data/vo-word-times.js');
const BOARD = Object.freeze({
left: 112, top: 104, width: 1600, height: 820,
backdrop: 'assets/images/workshop/worktable.webp',
surface: Object.freeze({ left: 20, top: 150, width: 1560, height: 640 }),
canvas: Object.freeze({ width: 1560, height: 640 }),
});
const READING_MS_PER_CHARACTER = 58;
function wordDelays(text, spoken, typingMs) {
const words = text.split(' ');
const times = spoken.clipId ? VO_WORD_TIMES[spoken.clipId] : null;
const synced = Array.isArray(times) && times.length === words.length;
const step = words.length > 1 ? Math.max(40, Math.min(220, (typingMs - 300) / (words.length - 1))) : 0;
return words.map((_, i) => Math.round(synced ? times[i] / (spoken.rate ?? 1) : i * step));
}
function phraseIndex(text, phrase) {
const clean = (w) => w.toLowerCase().replace(/[.,!?;:]+$/, '');
const words = text.split(' ').map(clean);
const wanted = phrase.split(' ').map(clean);
for (let i = 0; i + wanted.length <= words.length; i += 1) {
if (wanted.every((w, k) => words[i + k] === w)) return i;
}
return -1;
}
const OPEN_MS = 1000;
const TAPE_MS = 560;
function createWorkshopBoard({ hostEl, voice, audio }) {
const root = document.createElement('div');
root.className = 'workshop';
root.dataset.state = 'ENTERING';
root.setAttribute('aria-label', LEARNING_COPY.workshopTitle);
root.innerHTML = `
    <div class="workshop__card">
      <div class="workshop__paper" aria-hidden="true"><span class="workshop__tape workshop__tape--tl"></span><span class="workshop__tape workshop__tape--tr"></span><span class="workshop__tape workshop__tape--bl"></span><span class="workshop__tape workshop__tape--br"></span></div>
      <div class="ws-narration" role="status" aria-live="polite" hidden>
        <p class="ws-narration__text"></p>
      </div>
      <div class="workshop__surface">
        <div class="ws-stage"></div>
        <div class="ws-overlay"></div>
      </div>
    </div>
    <span class="workshop__roll" aria-hidden="true"></span>
`;
hostEl.appendChild(root);
const stageEl = root.querySelector('.ws-stage');
const overlayEl = root.querySelector('.ws-overlay');
const narrationEl = root.querySelector('.ws-narration');
const textEl = root.querySelector('.ws-narration__text');
const reduced = () => prefersReducedMotion();
let cueTimers = [];
let currentLine = '';
const cancelCues = () => { cueTimers.forEach(clearTimeout); cueTimers = []; };
function scheduleCues(text, spoken, typingMs, cues) {
cancelCues();
if (!cues?.length) return;
const delays = wordDelays(text, spoken, typingMs);
const start = () => {
for (const cue of cues) {
const index = phraseIndex(text, cue.phrase);
const at = reduced() ? 0 : index >= 0 ? delays[index] : 0;
cueTimers.push(setTimeout(() => { try { cue.run(); } catch (error) { console.error('[learning] cue', error); } }, at));
}
};
(spoken.started ?? Promise.resolve()).then(start);
}
function setTone(tone) {
if (tone) narrationEl.dataset.tone = tone;
else delete narrationEl.dataset.tone;
}
return {
root, stageEl, overlayEl, narrationEl,
cancelCues,
ready() {
root.classList.remove('is-lowered');
root.classList.add('is-ready');
},
async rise({ signal } = {}) {
root.classList.remove('is-lowered');
root.classList.add('is-ready');
await new Promise((resolve) => requestAnimationFrame(resolve));
root.classList.remove('is-ready');
root.classList.add('is-opening');
audio?.play('paperUnfold');
await wait(reduced() ? 0 : OPEN_MS, signal).catch(() => {});
root.classList.remove('is-opening');
root.classList.add('is-taping');
audio?.play('stamp');
await wait(reduced() ? 0 : TAPE_MS, signal).catch(() => {});
root.classList.remove('is-taping');
root.classList.add('is-up');
},
async lower({ signal } = {}) {
await wait(reduced() ? 0 : 200, signal).catch(() => {});
},
setState(name) {
root.dataset.state = name;
},
narrate(text, { focus = null, cues = null, tone = null } = {}) {
narrationEl.hidden = false;
setTone(tone);
playClassAnimation(narrationEl, 'is-swapping', 360);
const spoken = voice.say(text, { speaker: 'builder' });
const typingMs = spoken.spoke ? Math.max(300, (spoken.seconds - 0.35) * 1000) : Math.min(4200, text.length * READING_MS_PER_CHARACTER);
currentLine = text;
const typed = revealWords(textEl, text, typingMs, focus, { times: spoken.clipId ? VO_WORD_TIMES[spoken.clipId] : null, rate: spoken.rate ?? 1, started: spoken.started });
scheduleCues(text, spoken, typingMs, cues);
return { finished: Promise.all([spoken.finished, typed]).then(() => undefined), seconds: spoken.seconds };
},
showText(text) {
if (!text) return;
narrationEl.hidden = false;
setTone(null);
currentLine = text;
textEl.textContent = text;
playClassAnimation(narrationEl, 'is-swapping', 360);
},
get narrationText() {
return currentLine || (textEl.querySelector('.visually-hidden')?.textContent ?? textEl.textContent);
},
stopVoice() {
voice.stop();
},
clearNarration() {
currentLine = '';
textEl.textContent = '';
setTone(null);
},
hideNarration() {
narrationEl.hidden = true;
},
destroy() {
root.remove();
},
};
}
return { BOARD, createWorkshopBoard };
});
__define('js/learning/triangle-model.js', function () {
const PX_PER_CM = 92;
const MIN_VERTEX_GAP_CM = 1.6;
const MIN_ALTITUDE_CM = 1.1;
const MIN_ANGLE_DEG = 10;
const SNAP_RADIUS_PX = 10;
const EQUAL_CM_TOLERANCE = 0.03;
const RIGHT_DEG_TOLERANCE = 0.49;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const length = (a) => Math.hypot(a[0], a[1]);
const dist = (a, b) => length(sub(a, b));
const unit = (a) => {
const l = length(a) || 1;
return [a[0] / l, a[1] / l];
};
const perp = (a) => [-a[1], a[0]];
const others = (index) => [(index + 1) % 3, (index + 2) % 3];
const vec = Object.freeze({ sub, add, mul, dot, cross, length, dist, unit, perp });
function sideLengthsPx(vertices) {
return [0, 1, 2].map((i) => dist(vertices[i], vertices[(i + 1) % 3]));
}
function anglesDeg(vertices) {
return vertices.map((vertex, index) => {
const [j, k] = others(index);
const u = sub(vertices[j], vertex);
const v = sub(vertices[k], vertex);
const cosine = dot(u, v) / ((length(u) * length(v)) || 1);
return (Math.acos(Math.min(1, Math.max(-1, cosine))) * 180) / Math.PI;
});
}
const nearlyEqualCm = (a, b) => Math.abs(a - b) <= EQUAL_CM_TOLERANCE;
function classifyBySides(cm) {
const pairs = [nearlyEqualCm(cm[0], cm[1]), nearlyEqualCm(cm[1], cm[2]), nearlyEqualCm(cm[2], cm[0])].filter(Boolean).length;
if (pairs >= 2) return 'equilateral';
if (pairs === 1) return 'isosceles';
return 'scalene';
}
function classifyByAngles(deg) {
const largest = Math.max(...deg);
if (Math.abs(largest - 90) <= RIGHT_DEG_TOLERANCE) return 'right';
if (largest > 90) return 'obtuse';
return 'acute';
}
const EQUAL_DEG_TOLERANCE = 0.05;
function displayDegrees(deg) {
const near = (d) => [Math.floor(d) - 1, Math.floor(d), Math.ceil(d), Math.ceil(d) + 1];
const options = deg.map((d) => (Math.abs(d - 90) <= RIGHT_DEG_TOLERANCE ? [90] : [...new Set(near(d))].filter((v) => v > 0 && v !== 90)));
const pairs = [[0, 1], [1, 2], [0, 2]].filter(([i, j]) => Math.abs(deg[i] - deg[j]) < EQUAL_DEG_TOLERANCE);
let best = null;
for (const a of options[0]) for (const b of options[1]) for (const c of options[2]) {
const shown = [a, b, c];
if (a + b + c !== 180 || pairs.some(([i, j]) => shown[i] !== shown[j])) continue;
const errors = shown.map((v, i) => Math.abs(v - deg[i]));
const cost = errors.reduce((sum, e) => sum + e, 0) + Math.max(...errors) * 0.01;
if (!best || cost < best.cost) best = { shown, cost };
}
return best ? best.shown : deg.map(Math.round);
}
function measure(vertices, pxPerCm = PX_PER_CM) {
const px = sideLengthsPx(vertices);
const cm = px.map((value) => value / pxPerCm);
const deg = anglesDeg(vertices);
const equalSides = cm.map((value, i) => others(i).some((j) => nearlyEqualCm(value, cm[j])));
const rightAt = deg.findIndex((value) => Math.abs(value - 90) <= RIGHT_DEG_TOLERANCE);
const obtuseAt = deg.findIndex((value) => value > 90 + RIGHT_DEG_TOLERANCE);
return {
px, cm, deg, equalSides, rightAt, obtuseAt,
shownCm: cm.map((value, i) => {
const group = [i, ...others(i).filter((j) => nearlyEqualCm(value, cm[j]))];
return formatCm(group.reduce((sum, k) => sum + cm[k], 0) / group.length);
}),
shownDeg: displayDegrees(deg),
bySides: classifyBySides(cm),
byAngles: classifyByAngles(deg),
};
}
function formatCm(cm) {
const rounded = Math.round(cm * 10) / 10;
return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} cm`;
}
function formatDeg(deg) {
return `${Math.round(deg)}°`;
}
function cmPointsFromSpec(spec) {
if (spec.pts) return spec.pts.map((p) => [p[0], p[1]]);
if (spec.angles) {
const [A, B, C] = spec.angles.map((d) => (d * Math.PI) / 180);
const base = spec.base ?? 6;
const ab = (base * Math.sin(C)) / Math.sin(A);
return [[ab * Math.cos(B), ab * Math.sin(B)], [0, 0], [base, 0]];
}
const [ab, bc, ca] = spec.sides;
const cosB = Math.min(1, Math.max(-1, (ab * ab + bc * bc - ca * ca) / (2 * ab * bc)));
const angleB = Math.acos(cosB);
return [[ab * Math.cos(angleB), ab * Math.sin(angleB)], [0, 0], [bc, 0]];
}
function layoutFromSpec(spec, { cx, cy = null, baseY = null, pxPerCm = PX_PER_CM }) {
const pts = cmPointsFromSpec(spec);
const xs = pts.map((p) => p[0]);
const ys = pts.map((p) => p[1]);
const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
const minY = Math.min(...ys);
const maxY = Math.max(...ys);
const bottom = baseY ?? (cy + ((maxY - minY) * pxPerCm) / 2);
return pts.map(([x, y]) => [cx + (x - midX) * pxPerCm, bottom - (y - minY) * pxPerCm]);
}
function isValidTriangle(vertices, bounds = null) {
const px = sideLengthsPx(vertices);
if (px.some((value) => value < MIN_VERTEX_GAP_CM * PX_PER_CM)) return false;
if (anglesDeg(vertices).some((value) => value < MIN_ANGLE_DEG)) return false;
if (bounds && vertices.some(([x, y]) => x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom)) return false;
return true;
}
function clampToBounds(point, bounds) {
if (!bounds) return point;
return [Math.min(bounds.right, Math.max(bounds.left, point[0])), Math.min(bounds.bottom, Math.max(bounds.top, point[1]))];
}
function constrainVertex(index, wanted, vertices, bounds) {
const [j, k] = others(index);
const a = vertices[j];
const b = vertices[k];
const n = unit(perp(sub(b, a)));
const side = Math.sign(dot(sub(vertices[index], a), n)) || 1;
const minAltitude = MIN_ALTITUDE_CM * PX_PER_CM;
const minGap = MIN_VERTEX_GAP_CM * PX_PER_CM;
let point = clampToBounds(wanted, bounds);
for (let pass = 0; pass < 2; pass += 1) {
const altitude = dot(sub(point, a), n) * side;
if (altitude < minAltitude) point = add(point, mul(n, (minAltitude - altitude) * side));
for (const fixed of [a, b]) {
const gap = dist(point, fixed);
if (gap < minGap) {
const away = gap < 1e-6 ? mul(n, side) : unit(sub(point, fixed));
point = add(fixed, mul(away, minGap));
}
}
point = clampToBounds(point, bounds);
}
const candidate = vertices.map((v, i) => (i === index ? point : v));
if (isValidTriangle(candidate, bounds)) return point;
let lo = 0;
let hi = 1;
const from = vertices[index];
for (let step = 0; step < 8; step += 1) {
const mid = (lo + hi) / 2;
const test = add(from, mul(sub(point, from), mid));
if (isValidTriangle(vertices.map((v, i) => (i === index ? test : v)), bounds)) lo = mid;
else hi = mid;
}
return add(from, mul(sub(point, from), lo));
}
const projectOntoLine = (p, origin, direction) => add(origin, mul(direction, dot(sub(p, origin), direction)));
const projectOntoCircle = (p, centre, radius, fallbackDirection) => {
const away = sub(p, centre);
return add(centre, mul(length(away) < 1e-6 ? fallbackDirection : unit(away), radius));
};
function snapCandidates(goal, index, vertices, wanted) {
const [j, k] = others(index);
const a = vertices[j];
const b = vertices[k];
const ab = sub(b, a);
const l = length(ab);
const direction = unit(ab);
const n = perp(direction);
const m = mul(add(a, b), 0.5);
const side = Math.sign(dot(sub(wanted, a), n)) || 1;
const points = [];
const loci = [];
const addLine = (kind, origin) => loci.push({ kind, point: projectOntoLine(wanted, origin, n) });
const addCircle = (kind, centre, radius) => loci.push({ kind, point: projectOntoCircle(wanted, centre, radius, mul(n, side)) });
if (goal === 'isosceles' || goal === 'rightIsosceles') {
addLine('equal', m);
addCircle('equal', a, l);
addCircle('equal', b, l);
}
if (goal === 'equilateral') {
points.push({ kind: 'equilateral', point: add(m, mul(n, (Math.sqrt(3) / 2) * l * side)) });
}
if (goal === 'right' || goal === 'rightIsosceles') {
addCircle('right', m, l / 2);
addLine('right', a);
addLine('right', b);
}
if (goal === 'rightIsosceles') {
points.push(
{ kind: 'rightIsosceles', point: add(m, mul(n, (l / 2) * side)) },
{ kind: 'rightIsosceles', point: add(a, mul(n, l * side)) },
{ kind: 'rightIsosceles', point: add(b, mul(n, l * side)) },
);
}
return { points, loci };
}
function snapVertex(goal, index, wanted, vertices, radius = SNAP_RADIUS_PX) {
if (!goal) return { point: wanted, snapped: null };
const { points, loci } = snapCandidates(goal, index, vertices, wanted);
const nearest = (list, reach) => {
let best = null;
for (const candidate of list) {
const d = dist(candidate.point, wanted);
if (d <= reach && (!best || d < best.d)) best = { ...candidate, d };
}
return best;
};
const exact = nearest(points, radius * 1.6);
if (exact) return { point: exact.point, snapped: exact.kind };
const partial = nearest(loci, radius);
if (partial) return { point: partial.point, snapped: partial.kind };
return { point: wanted, snapped: null };
}
function goalMet(goal, measured) {
switch (goal) {
case 'isosceles': return measured.bySides === 'isosceles';
case 'equilateral': return measured.bySides === 'equilateral';
case 'right': return measured.byAngles === 'right';
case 'obtuse': return measured.byAngles === 'obtuse';
case 'rightIsosceles': return measured.bySides === 'isosceles' && measured.byAngles === 'right';
default: return false;
}
}
function solutionFor(goal, index, vertices, bounds = null) {
const [j, k] = others(index);
const a = vertices[j];
const b = vertices[k];
const ab = sub(b, a);
const l = length(ab);
const direction = unit(ab);
const n = perp(direction);
const m = mul(add(a, b), 0.5);
const current = vertices[index];
const side = Math.sign(dot(sub(current, a), n)) || 1;
const up = mul(n, side);
const candidates = [];
if (goal === 'isosceles') {
const onBisector = projectOntoLine(current, m, n);
const apex = add(m, mul(up, (Math.sqrt(3) / 2) * l));
candidates.push(dist(onBisector, apex) < 12 ? add(m, mul(up, dot(sub(onBisector, m), up) * 0.8)) : onBisector);
candidates.push(add(m, mul(up, l * 0.55)), add(m, mul(up, l * 1.1)));
for (const [centre, awayFrom] of [[a, b], [b, a]]) {
const towards = unit(add(mul(unit(sub(centre, awayFrom)), 0.35), up));
candidates.push(add(centre, mul(towards, l)));
}
} else if (goal === 'equilateral') {
candidates.push(add(m, mul(up, (Math.sqrt(3) / 2) * l)));
} else if (goal === 'right') {
candidates.push(add(m, mul(up, l / 2)), add(a, mul(up, l * 0.75)), add(b, mul(up, l * 0.75)));
} else if (goal === 'obtuse') {
candidates.push(add(m, mul(up, l * 0.28)), add(m, mul(up, l * 0.22)));
} else if (goal === 'rightIsosceles') {
candidates.push(add(m, mul(up, l / 2)), add(a, mul(up, l)), add(b, mul(up, l)));
} else {
return current;
}
const usable = candidates.filter((point) => {
const trial = vertices.map((v, i) => (i === index ? point : v));
return isValidTriangle(trial, bounds) && goalMet(goal, measure(trial.map((v, i) => (i === index ? snapVertex(goal, index, point, vertices).point : v))));
});
const pool = usable.length ? usable : candidates;
return pool.reduce((best, point) => (dist(point, current) < dist(best, current) ? point : best), pool[0]);
}
return { PX_PER_CM, MIN_ALTITUDE_CM, SNAP_RADIUS_PX, vec, classifyBySides, classifyByAngles, displayDegrees, measure, formatCm, formatDeg, cmPointsFromSpec, layoutFromSpec, isValidTriangle, constrainVertex, snapVertex, goalMet, solutionFor };
});
__define('js/learning/triangle-draw.js', function () {
const { vec } = __require('js/learning/triangle-model.js');
const SVG_NS = 'http://www.w3.org/2000/svg';
const ARC_RADIUS = 38;
const SQUARE_SIZE = 24;
const TICK_HALF = 12;
const SIDE_LABEL_GAP = 38;
function svgEl(name, attributes = {}, children = []) {
const element = document.createElementNS(SVG_NS, name);
for (const [key, value] of Object.entries(attributes)) {
if (value !== undefined && value !== null) element.setAttribute(key, String(value));
}
for (const child of children) element.appendChild(child);
return element;
}
const fmt = (n) => (Math.round(n * 10) / 10).toString();
function outwardNormal(vertices, i) {
const a = vertices[i];
const b = vertices[(i + 1) % 3];
const c = vertices[(i + 2) % 3];
const mid = vec.mul(vec.add(a, b), 0.5);
let n = vec.perp(vec.unit(vec.sub(b, a)));
if (vec.dot(n, vec.sub(c, mid)) > 0) n = vec.mul(n, -1);
return n;
}
function sideMidpoint(vertices, i) {
return vec.mul(vec.add(vertices[i], vertices[(i + 1) % 3]), 0.5);
}
function sideLabelPoint(vertices, i, gap = SIDE_LABEL_GAP) {
return vec.add(sideMidpoint(vertices, i), vec.mul(outwardNormal(vertices, i), gap));
}
function cornerFrame(vertices, i) {
const u = vec.unit(vec.sub(vertices[(i + 1) % 3], vertices[i]));
const w = vec.unit(vec.sub(vertices[(i + 2) % 3], vertices[i]));
const theta = Math.acos(Math.min(1, Math.max(-1, vec.dot(u, w))));
return { u, w, theta, bisector: vec.unit(vec.add(u, w)) };
}
function arcPath(vertices, i, radius = ARC_RADIUS, fraction = 1) {
const { u, w, theta } = cornerFrame(vertices, i);
const v = vertices[i];
const sign = vec.cross(u, w) > 0 ? 1 : -1;
const angle = theta * fraction;
const end = [u[0] * Math.cos(angle) - sign * u[1] * Math.sin(angle), sign * u[0] * Math.sin(angle) + u[1] * Math.cos(angle)];
const start = vec.add(v, vec.mul(u, radius));
const stop = vec.add(v, vec.mul(end, radius));
return `M ${fmt(start[0])} ${fmt(start[1])} A ${radius} ${radius} 0 0 ${sign > 0 ? 1 : 0} ${fmt(stop[0])} ${fmt(stop[1])}`;
}
function squarePoints(vertices, i, size = SQUARE_SIZE) {
const { u, w } = cornerFrame(vertices, i);
const v = vertices[i];
const p = vec.add(v, vec.mul(u, size));
const q = vec.add(vec.add(v, vec.mul(u, size)), vec.mul(w, size));
const r = vec.add(v, vec.mul(w, size));
return [p, q, r].map((pt) => `${fmt(pt[0])},${fmt(pt[1])}`).join(' ');
}
function tickSegment(vertices, i, half = TICK_HALF, offset = 0) {
const direction = vec.unit(vec.sub(vertices[(i + 1) % 3], vertices[i]));
const n = vec.perp(direction);
const centre = vec.add(sideMidpoint(vertices, i), vec.mul(direction, offset));
const p = vec.add(centre, vec.mul(n, half));
const q = vec.sub(centre, vec.mul(n, half));
return { x1: fmt(p[0]), y1: fmt(p[1]), x2: fmt(q[0]), y2: fmt(q[1]) };
}
function centroid(vertices) {
return [(vertices[0][0] + vertices[1][0] + vertices[2][0]) / 3, (vertices[0][1] + vertices[1][1] + vertices[2][1]) / 3];
}
function valueHues(labels) {
const seen = [];
return labels.map((label) => { let k = seen.indexOf(label); if (k < 0) { seen.push(label); k = seen.length - 1; } return k; });
}
return { svgEl, fmt, outwardNormal, sideLabelPoint, cornerFrame, arcPath, squarePoints, tickSegment, centroid, valueHues };
});
__define('js/learning/triangle-figure.js', function () {
const { cmPointsFromSpec, layoutFromSpec, measure, formatDeg, PX_PER_CM } = __require('js/learning/triangle-model.js');
const { svgEl, fmt, sideLabelPoint, arcPath, squarePoints, tickSegment, outwardNormal, cornerFrame, valueHues } = __require('js/learning/triangle-draw.js');
const MAX_SCALE = PX_PER_CM * 0.78;
function insideLabelPoint(vertices, i, { radius, fontSize, text = '00°' }) {
const { u, w, theta, bisector } = cornerFrame(vertices, i);
const hw = text.length * fontSize * 0.29 + 2;
const hh = fontSize * 0.5;
const arcGap = radius > 0 ? fontSize * 0.3 : 0;
const sideGap = fontSize * 0.12;
const inward = (dir, other) => { const n = [-dir[1], dir[0]]; return n[0] * other[0] + n[1] * other[1] > 0 ? n : [-n[0], -n[1]]; };
const normals = [inward(u, w), inward(w, u)];
const corners = [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]];
const offArc = (cx, cy) => Math.hypot(Math.max(0, Math.abs(cx) - hw), Math.max(0, Math.abs(cy) - hh)) >= radius + arcGap;
const inside = (cx, cy) => normals.every((n) => Math.min(...corners.map(([ox, oy]) => (cx + ox) * n[0] + (cy + oy) * n[1])) >= sideGap);
const reach = (dir, ok) => {
let lo = 0;
let hi = (radius + fontSize) * 10;
for (let step = 0; step < 28; step += 1) {
const mid = (lo + hi) / 2;
if (ok(dir[0] * mid, dir[1] * mid)) hi = mid; else lo = mid;
}
return [dir[0] * hi, dir[1] * hi];
};
const base = Math.atan2(bisector[1], bisector[0]);
const limit = theta / 2 - 0.05;
const STEP = Math.PI / 90;
for (let k = 0; k * STEP <= limit; k += 1) {
for (const sign of k === 0 ? [1] : [1, -1]) {
const phi = base + sign * k * STEP;
const [cx, cy] = reach([Math.cos(phi), Math.sin(phi)], offArc);
if (inside(cx, cy)) return [vertices[i][0] + cx, vertices[i][1] + cy];
}
}
const [cx, cy] = reach(bisector, (x, y) => offArc(x, y) && inside(x, y));
return [vertices[i][0] + cx, vertices[i][1] + cy];
}
function boxInTriangle(vertices, at, hw, hh) {
const [cx, cy] = vertices.reduce(([x, y], p) => [x + p[0] / 3, y + p[1] / 3], [0, 0]);
for (let i = 0; i < 3; i += 1) {
const a = vertices[i];
const b = vertices[(i + 1) % 3];
let n = [a[1] - b[1], b[0] - a[0]];
const len = Math.hypot(n[0], n[1]) || 1;
n = [n[0] / len, n[1] / len];
if ((cx - a[0]) * n[0] + (cy - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
const reach = Math.abs(n[0]) * hw + Math.abs(n[1]) * hh;
if ((at[0] - a[0]) * n[0] + (at[1] - a[1]) * n[1] < reach + 1) return false;
}
return true;
}
function outsideLabelPoint(vertices, i, text, fontSize) {
const { bisector } = cornerFrame(vertices, i);
const w = text.length * fontSize * 0.29 + 3;
const h = fontSize * 0.5 + 2;
const [vx, vy] = vertices[i];
if (bisector[1] < -0.2) return [vx + (bisector[0] > 0 ? -1 : 1) * w * 0.55, vy + h + 6];
return [vx - bisector[0] * (w + 10), vy - bisector[1] * (h + 12)];
}
function placeClearOfEachOther(vertices, points, texts, degrees, fontSize) {
const half = (i) => [texts[i].length * fontSize * 0.29 + 3, fontSize * 0.5 + 2];
const overlap = (i, j) => {
const [wi, hi] = half(i);
const [wj, hj] = half(j);
return Math.abs(points[i][0] - points[j][0]) < wi + wj && Math.abs(points[i][1] - points[j][1]) < hi + hj;
};
for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) {
if (!overlap(i, j)) continue;
const k = degrees[i] >= degrees[j] ? i : j;
const { bisector } = cornerFrame(vertices, k);
const [w, h] = half(k);
const [vx, vy] = vertices[k];
if (bisector[1] < -0.2) {
const side = bisector[0] > 0 ? -1 : 1;
points[k] = [vx + side * (w + 14), vy - h * 0.2];
} else {
points[k] = [vx - bisector[0] * (w + 10), vy - bisector[1] * (h + 12)];
}
}
}
const ARC_PER_STROKE = 7;
const CARD_ARC_RADIUS = 48;
const markRadius = (radius, stroke) => Math.max(radius, stroke * ARC_PER_STROKE);
function drawTriangleGroup(vertices, { labels = null, ticks = false, arcs = false, square = true, stroke = 6, labelSize = 22, radius: baseRadius = 34, pxPerCm = PX_PER_CM, unit = 'cm', highlight = null, className = '' } = {}) {
const radius = markRadius(baseRadius, stroke);
const m = measure(vertices, pxPerCm);
const g = svgEl('g', { class: `ws-figure-group ${className}`.trim() });
const angleHue = valueHues(m.shownDeg);
const sideHue = valueHues(m.shownCm);
const showAngles = labels === 'angles' || labels === 'both';
const rims = svgEl('g', { class: 'ws-figure__sides ws-figure__rims' });
const sides = svgEl('g', { class: 'ws-figure__sides' });
for (let i = 0; i < 3; i += 1) {
const [x1, y1] = vertices[i];
const [x2, y2] = vertices[(i + 1) % 3];
const attrs = { x1: fmt(x1), y1: fmt(y1), x2: fmt(x2), y2: fmt(y2), 'data-index': i };
const strong = highlight === 'equal' && m.equalSides[i];
rims.appendChild(svgEl('line', { ...attrs, class: 'ws-figure__edge', style: `stroke-width:${fmt(stroke + 3)}` }));
sides.appendChild(svgEl('line', { ...attrs, class: `ws-figure__body${strong ? ' is-strong' : ''}`, style: `stroke-width:${fmt(stroke)}` }));
}
g.appendChild(rims);
const corners = svgEl('g', { class: 'ws-figure__marks' });
for (let i = 0; i < 3; i += 1) {
const isRight = m.rightAt === i;
const strong = (highlight === 'right' && isRight) || (highlight === 'obtuse' && m.obtuseAt === i) || highlight === 'acute';
const tint = `ws-corner--${m.obtuseAt === i ? 'obtuse' : angleHue[i]}${strong ? ' is-strong' : ''}`;
if (square && isRight && (arcs || showAngles)) {
const sq = squarePoints(vertices, i, radius * 0.72).split(' ');
corners.appendChild(svgEl('path', { d: `M ${fmt(vertices[i][0])} ${fmt(vertices[i][1])} L ${sq.join(' L ')} Z`, class: `ws-figure__wedge ${tint}` }));
corners.appendChild(svgEl('polyline', { points: sq.join(' '), class: `ws-figure__square ${tint}` }));
} else if (arcs) {
const arc = arcPath(vertices, i, radius);
corners.appendChild(svgEl('path', { d: `M ${fmt(vertices[i][0])} ${fmt(vertices[i][1])} L ${arc.slice(2)} Z`, class: `ws-figure__wedge ${tint}` }));
corners.appendChild(svgEl('path', { d: arc, class: `ws-figure__arc ${tint}` }));
}
}
g.appendChild(corners);
g.appendChild(sides);
const marks = svgEl('g', { class: 'ws-figure__ticks' });
if (ticks) {
m.equalSides.forEach((equal, i) => {
if (equal) marks.appendChild(svgEl('line', { ...tickSegment(vertices, i, Math.max(7, stroke * 1.3)), class: 'ws-figure__tick', style: `stroke-width:${fmt(Math.max(2.5, stroke * 0.55))}` }));
});
}
g.appendChild(marks);
for (let i = 0; i < 3; i += 1) {
const [x, y] = vertices[i];
g.appendChild(svgEl('circle', { cx: fmt(x), cy: fmt(y), r: fmt(Math.max(3.5, stroke * 0.75)), class: 'ws-figure__node' }));
}
for (const { kind, i, text, at: [x, y] } of labelLayout(vertices, m, { labels, arcs, square, stroke, labelSize, radius, unit })) {
const tint = kind === 'side' ? `ws-figure__label--side ws-sidehue--${sideHue[i]}` : `ws-figure__label--angle ws-corner--${m.obtuseAt === i ? 'obtuse' : angleHue[i]}`;
g.appendChild(svgEl('text', { x: fmt(x), y: fmt(y), 'data-index': i, class: `ws-figure__label ${tint}`, style: `font-size:${labelSize}px` }, [document.createTextNode(text)]));
}
return { group: g, vertices, measured: m };
}
function labelLayout(vertices, m, { labels, arcs, square, stroke, labelSize, radius: baseRadius, unit = 'cm' }) {
const radius = markRadius(baseRadius, stroke);
const out = [];
if (labels === 'sides' || labels === 'both') {
for (let i = 0; i < 3; i += 1) {
const text = unit === 'cm' ? m.shownCm[i] : m.shownCm[i].replace(/cm$/, unit);
const n = outwardNormal(vertices, i);
const gap = stroke + 8 + Math.abs(n[0]) * (text.length * labelSize * 0.29) + Math.abs(n[1]) * (labelSize * 0.55);
out.push({ kind: 'side', i, text, at: sideLabelPoint(vertices, i, gap) });
}
}
if (labels === 'angles' || labels === 'both') {
const texts = [0, 1, 2].map((i) => formatDeg(m.shownDeg[i]));
const points = [0, 1, 2].map((i) => insideLabelPoint(vertices, i, { radius: (arcs || (square && m.rightAt === i)) ? radius : 0, fontSize: labelSize, text: texts[i] }));
for (let i = 0; i < 3; i += 1) {
if (!boxInTriangle(vertices, points[i], texts[i].length * labelSize * 0.29 + 2, labelSize * 0.5)) points[i] = outsideLabelPoint(vertices, i, texts[i], labelSize);
}
placeClearOfEachOther(vertices, points, texts, m.shownDeg, labelSize);
for (let i = 0; i < 3; i += 1) out.push({ kind: 'angle', i, text: texts[i], at: points[i] });
}
return out;
}
function figureBox(vertices, m, opts) {
const r = Math.max(3.5, opts.stroke * 0.75) + 2;
const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
const grow = (x, y, hw, hh) => { box.x0 = Math.min(box.x0, x - hw); box.x1 = Math.max(box.x1, x + hw); box.y0 = Math.min(box.y0, y - hh); box.y1 = Math.max(box.y1, y + hh); };
for (const [x, y] of vertices) grow(x, y, r, r);
for (const { text, at: [x, y] } of labelLayout(vertices, m, opts)) grow(x, y, text.length * opts.labelSize * 0.29 + 4, opts.labelSize * 0.5 + 4);
return box;
}
function placeSpec(spec, { cx, cy, pxPerCm }) {
return layoutFromSpec(spec, { cx, cy, pxPerCm });
}
function fitScale(spec, width, height, pad) {
const pts = cmPointsFromSpec(spec);
const xs = pts.map((p) => p[0]);
const ys = pts.map((p) => p[1]);
const spanX = Math.max(...xs) - Math.min(...xs);
const spanY = Math.max(...ys) - Math.min(...ys);
return Math.min(MAX_SCALE, (width - pad * 2) / spanX, (height - pad * 2) / spanY);
}
function fitRow(specs, { width, height, gap = 48, maxScale = Infinity, stroke = () => 6, ...options }) {
const opts = { labels: null, arcs: false, square: true, labelSize: 22, radius: 34, ...options };
const lay = (s) => {
const figures = specs.map((spec) => {
const pts = placeSpec(spec, { cx: 0, cy: 0, pxPerCm: s });
const base = Math.max(...pts.map((p) => p[1]));
const vertices = pts.map(([x, y]) => [x, y - base]);
return { vertices, box: figureBox(vertices, measure(vertices, s), { ...opts, stroke: stroke(s) }) };
});
const w = figures.reduce((sum, f) => sum + f.box.x1 - f.box.x0, 0) + gap * (figures.length - 1);
const y0 = Math.min(...figures.map((f) => f.box.y0));
return { figures, w, h: Math.max(...figures.map((f) => f.box.y1)) - y0, y0 };
};
let s = 40;
for (let pass = 0; pass < 4; pass += 1) {
const a = lay(s);
const b = lay(s * 1.1);
const pw = (b.w - a.w) / (0.1 * s);
const ph = (b.h - a.h) / (0.1 * s);
s = Math.min(maxScale, (width - (a.w - pw * s)) / pw, (height - (a.h - ph * s)) / ph);
}
const row = lay(s);
let x = (width - row.w) / 2;
const figures = row.figures.map((f) => {
const dx = x - f.box.x0;
x += f.box.x1 - f.box.x0 + gap;
const vertices = f.vertices.map(([vx, vy]) => [vx + dx, vy - row.y0]);
const xs = vertices.map((p) => p[0]);
return { vertices, cx: (Math.min(...xs) + Math.max(...xs)) / 2 };
});
return { scale: s, height: row.h, figures };
}
function buildTriangleFigure(spec, { width = 260, height = 200, pad = 34, maxScale = MAX_SCALE, ...options } = {}) {
const opts = { labels: null, arcs: false, square: true, stroke: 6, labelSize: 22, radius: 34, ...options };
const labelPad = opts.labels === 'sides' || opts.labels === 'both' ? pad + opts.labelSize * 1.6 : pad;
let scale = Math.min(maxScale, fitScale(spec, width, height, labelPad));
let vertices = placeSpec(spec, { cx: width / 2, cy: height / 2, pxPerCm: scale });
for (let pass = 0; pass < 3; pass += 1) {
const xs = vertices.map((p) => p[0]);
const ys = vertices.map((p) => p[1]);
const box = figureBox(vertices, measure(vertices, scale), opts);
const spanX = (Math.max(...xs) - Math.min(...xs)) / scale;
const spanY = (Math.max(...ys) - Math.min(...ys)) / scale;
const outX = (Math.min(...xs) - box.x0) + (box.x1 - Math.max(...xs));
const outY = (Math.min(...ys) - box.y0) + (box.y1 - Math.max(...ys));
scale = Math.min(maxScale, (width - 2 * pad - outX) / spanX, (height - 2 * pad - outY) / spanY);
vertices = placeSpec(spec, { cx: width / 2, cy: height / 2, pxPerCm: scale });
}
const box = figureBox(vertices, measure(vertices, scale), opts);
const shift = [width / 2 - (box.x0 + box.x1) / 2, height / 2 - (box.y0 + box.y1) / 2];
vertices = vertices.map(([x, y]) => [x + shift[0], y + shift[1]]);
const svg = svgEl('svg', { class: 'ws-figure', viewBox: `0 0 ${width} ${height}`, width, height, 'aria-hidden': 'true' });
const drawn = drawTriangleGroup(vertices, { ...options, pxPerCm: scale });
svg.appendChild(drawn.group);
return { svg, vertices, measured: drawn.measured, scale };
}
return { insideLabelPoint, CARD_ARC_RADIUS, drawTriangleGroup, placeSpec, fitScale, fitRow, buildTriangleFigure };
});
__define('js/learning/triangle-canvas.js', function () {
const { measure, formatDeg, constrainVertex, snapVertex, goalMet, solutionFor, vec, PX_PER_CM } = __require('js/learning/triangle-model.js');
const { svgEl, fmt, sideLabelPoint, arcPath, squarePoints, tickSegment, cornerFrame, outwardNormal, centroid, valueHues } = __require('js/learning/triangle-draw.js');
const { drawTriangleGroup, insideLabelPoint } = __require('js/learning/triangle-figure.js');
const { tween, easings, wait, prefersReducedMotion, playClassAnimation } = __require('js/core/motion.js');
const VERTEX_HIT_RADIUS = 46;
const DEFAULT_VISIBLE = Object.freeze({ sides: true, vertices: true, sideLabels: false, angleArcs: false, angleLabels: false, ticks: false, square: false, questionMarks: false });
const CORNER_RADIUS = 70;
const TRACE_SIDE_MS = 1000;
const TRACE_CORNER_MS = 800;
const SQUARE = CORNER_RADIUS * 0.72;
const ANGLE_FONT = 30;
const normaliseSet = (value) => (value === true ? [0, 1, 2] : Array.isArray(value) ? value : []);
let clipCount = 0;
function createTriangleCanvas({ host, width, height, audio }) {
const svg = svgEl('svg', { class: 'ws-canvas', viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' });
host.appendChild(svg);
const defs = svgEl('defs');
svg.appendChild(defs);
const gradient = (id, stops, attrs) => {
const g = svgEl('linearGradient', { id, ...attrs });
stops.forEach(([offset, color]) => g.appendChild(svgEl('stop', { offset, 'stop-color': color })));
defs.appendChild(g);
};
gradient('ws-tape-steel', [['0', '#ffe680'], ['0.45', '#f7c936'], ['1', '#dba01c']], { x1: 0, y1: 0, x2: 0, y2: 1 });
gradient('ws-acrylic', [['0', 'rgba(214, 240, 255, 0.78)'], ['1', 'rgba(150, 205, 240, 0.42)']], { x1: 0, y1: 0, x2: 1, y2: 1 });
const cam = svgEl('g', { class: 'ws-camera' });
const figLayer = svgEl('g', { class: 'ws-figures' });
const tri = svgEl('g', { class: 'ws-tri' });
const haloLayer = svgEl('g', { class: 'ws-halos' });
const markLayer = svgEl('g', { class: 'ws-marks' });
const sideLayer = svgEl('g', { class: 'ws-sides' });
const labelLayer = svgEl('g', { class: 'ws-labels' });
const toolLayer = svgEl('g', { class: 'ws-tools' });
const fxLayer = svgEl('g', { class: 'ws-fx' });
tri.append(haloLayer, markLayer, sideLayer, labelLayer);
cam.append(figLayer, tri, toolLayer, fxLayer);
svg.appendChild(cam);
const sides = [0, 1, 2].map((i) => {
const group = svgEl('g', { class: 'ws-side', 'data-index': i });
const edge = svgEl('line', { class: 'ws-side__edge' });
const body = svgEl('line', { class: 'ws-side__body' });
const tick = svgEl('line', { class: 'ws-tick' });
group.append(body, tick);
sideLayer.appendChild(group);
const halo = svgEl('g', { class: 'ws-side', 'data-index': i });
halo.appendChild(edge);
haloLayer.appendChild(halo);
const mirror = () => {
halo.setAttribute('class', group.getAttribute('class'));
if (group.dataset.tone) halo.dataset.tone = group.dataset.tone; else delete halo.dataset.tone;
};
new MutationObserver(mirror).observe(group, { attributes: true, attributeFilter: ['class', 'data-tone'] });
return { group, edge, body, tick };
});
const angles = [0, 1, 2].map((i) => {
const mark = svgEl('g', { class: 'ws-angle ws-angle--mark', 'data-index': i });
const wedge = svgEl('path', { class: 'ws-angle__wedge' });
const arc = svgEl('path', { class: 'ws-angle__arc' });
const square = svgEl('polyline', { class: 'ws-angle__square' });
mark.append(wedge, arc, square);
markLayer.appendChild(mark);
const group = svgEl('g', { class: 'ws-angle ws-angle--value', 'data-index': i });
const label = svgEl('text', { class: 'ws-angle__label' });
const query = svgEl('text', { class: 'ws-angle__query' }, [document.createTextNode('?')]);
group.append(label, query);
labelLayer.appendChild(group);
return { group, mark, wedge, arc, square, label, query };
});
const sideLabels = [0, 1, 2].map((i) => {
const group = svgEl('g', { class: 'ws-side-label', 'data-index': i });
const text = svgEl('text', { class: 'ws-side-label__text' });
group.append(text);
labelLayer.appendChild(group);
return { group, text };
});
const vertices = [0, 1, 2].map((i) => {
const group = svgEl('g', { class: 'ws-vertex', 'data-index': i });
const hit = svgEl('circle', { class: 'ws-vertex__hit', r: VERTEX_HIT_RADIUS });
const point = svgEl('g', { class: 'ws-vertex__point' });
const plate = svgEl('circle', { class: 'ws-vertex__plate', r: 11 });
const bolt = svgEl('circle', { class: 'ws-vertex__bolt', r: 4 });
point.append(plate, bolt);
group.append(hit, point);
tri.appendChild(group);
return { group, hit, point, plate, bolt };
});
let points = [[width / 2, 120], [width / 2 - 180, 420], [width / 2 + 180, 420]];
let visible = { ...DEFAULT_VISIBLE, sides: false, vertices: false };
let pxPerCm = PX_PER_CM;
let measured = measure(points, pxPerCm);
let drag = { enabled: false, goal: null, bounds: null, silentSnaps: false, onChange: null, onRelease: null, onPick: null };
let active = null;
let lastSnap = null;
let hint = null;
let camera = { tx: 0, ty: 0, k: 1 };
let figures = [];
const chips = [];
const reduced = () => prefersReducedMotion();
const setHidden = (element, hidden) => element.classList.toggle('ws-hidden', hidden);
const inSet = (value, i) => value === true || (Array.isArray(value) && value.includes(i));
const angleClass = (a, cls, on) => { a.group.classList.toggle(cls, on); a.mark.classList.toggle(cls, on); };
function cornerArc(pts, i, r = CORNER_RADIUS, fraction = 1) {
const { u, w, theta } = cornerFrame(pts, i);
const v = pts[i];
const sign = vec.cross(u, w) > 0 ? 1 : -1;
const trim = Math.min(theta * 0.3, Math.asin(Math.min(0.9, 8 / r)));
const a0 = trim;
const a1 = trim + (theta - 2 * trim) * fraction;
const dir = (a) => [u[0] * Math.cos(a) - sign * u[1] * Math.sin(a), sign * u[0] * Math.sin(a) + u[1] * Math.cos(a)];
const p0 = vec.add(v, vec.mul(dir(a0), r));
const p1 = vec.add(v, vec.mul(dir(a1), r));
return `M ${fmt(p0[0])} ${fmt(p0[1])} A ${r} ${r} 0 0 ${sign > 0 ? 1 : 0} ${fmt(p1[0])} ${fmt(p1[1])}`;
}
const cornerLabelPoint = (pts, i, text) => insideLabelPoint(pts, i, { radius: CORNER_RADIUS, fontSize: ANGLE_FONT, text });
function wedgePath(pts, i, radius = CORNER_RADIUS, fraction = 1) {
const v = pts[i];
return `M ${fmt(v[0])} ${fmt(v[1])} L ${arcPath(pts, i, radius, fraction).slice(2)} Z`;
}
function render() {
measured = measure(points, pxPerCm);
const angleHue = valueHues(measured.shownDeg);
const sideHue = valueHues(measured.shownCm);
for (let i = 0; i < 3; i += 1) {
const [x1, y1] = points[i];
const [x2, y2] = points[(i + 1) % 3];
const s = sides[i];
for (const line of [s.edge, s.body]) {
line.setAttribute('x1', fmt(x1)); line.setAttribute('y1', fmt(y1));
line.setAttribute('x2', fmt(x2)); line.setAttribute('y2', fmt(y2));
}
const tick = tickSegment(points, i, 13);
for (const [key, value] of Object.entries(tick)) s.tick.setAttribute(key, value);
setHidden(s.group, !visible.sides);
setHidden(s.tick, !(visible.ticks && measured.equalSides[i]));
const v = vertices[i];
v.group.setAttribute('transform', `translate(${fmt(points[i][0])} ${fmt(points[i][1])})`);
setHidden(v.group, !visible.vertices);
const a = angles[i];
const isRight = measured.rightAt === i;
a.arc.setAttribute('d', cornerArc(points, i));
a.wedge.setAttribute('d', wedgePath(points, i));
a.square.setAttribute('points', squarePoints(points, i, SQUARE));
const showArc = inSet(visible.angleArcs, i);
const showSquare = (visible.square || showArc) && isRight;
if (showSquare) {
const [p1, p2, p3] = squarePoints(points, i, SQUARE).split(' ');
a.wedge.setAttribute('d', `M ${fmt(points[i][0])} ${fmt(points[i][1])} L ${p1} L ${p2} L ${p3} Z`);
}
setHidden(a.arc, !showArc || showSquare);
setHidden(a.wedge, !showArc && !showSquare);
setHidden(a.square, !showSquare);
a.label.textContent = formatDeg(measured.shownDeg[i]);
const [lx, ly] = cornerLabelPoint(points, i, a.label.textContent);
for (const t of [a.label, a.query]) { t.setAttribute('x', fmt(lx)); t.setAttribute('y', fmt(ly)); }
setHidden(a.label, !inSet(visible.angleLabels, i));
setHidden(a.query, !inSet(visible.questionMarks, i) || inSet(visible.angleLabels, i));
a.group.dataset.hue = String(angleHue[i]);
a.mark.dataset.hue = String(angleHue[i]);
angleClass(a, 'is-right', isRight);
angleClass(a, 'is-obtuse', measured.obtuseAt === i);
const l = sideLabels[i];
l.group.dataset.hue = String(sideHue[i]);
l.text.textContent = measured.shownCm[i];
const normal = outwardNormal(points, i);
const half = l.text.textContent.length * 9.5;
const nx = Math.abs(normal[0]);
const gap = 34 + Math.abs(normal[1]) * 18 + nx * (1 - nx) * half;
const [px, py] = sideLabelPoint(points, i, gap);
const sx = px + normal[0] * half;
const sy = py;
l.group.style.setProperty('--ox', `${fmt(-normal[0] * gap * 0.75)}px`);
l.group.style.setProperty('--oy', `${fmt(-normal[1] * gap * 0.75)}px`);
l.text.setAttribute('x', fmt(sx)); l.text.setAttribute('y', fmt(sy));
setHidden(l.group, !inSet(visible.sideLabels, i));
}
tri.dataset.bySides = measured.bySides;
tri.dataset.byAngles = measured.byAngles;
}
function applyCamera() {
cam.setAttribute('transform', `translate(${fmt(camera.tx)} ${fmt(camera.ty)}) scale(${camera.k.toFixed(4)})`);
}
async function moveCamera(target, { duration = 1000, signal, ease = easings.inOutCubic } = {}) {
const from = { ...camera };
const to = { tx: target.tx ?? 0, ty: target.ty ?? 0, k: target.k ?? 1 };
if (reduced() || duration <= 0 || (Math.abs(to.k - from.k) < 1e-4 && Math.hypot(to.tx - from.tx, to.ty - from.ty) < 0.5)) {
camera = to;
applyCamera();
return;
}
await tween({ duration, ease, signal, onUpdate: (t) => {
const k = Math.exp(Math.log(from.k) + (Math.log(to.k) - Math.log(from.k)) * t);
const s = Math.abs(to.k - from.k) < 1e-4 ? t : (k - from.k) / (to.k - from.k);
camera = { k, tx: from.tx + (to.tx - from.tx) * s, ty: from.ty + (to.ty - from.ty) * s };
applyCamera();
} });
camera = to;
applyCamera();
}
const toView = (p) => [p[0] * camera.k + camera.tx, p[1] * camera.k + camera.ty];
const fromView = (p) => [(p[0] - camera.tx) / camera.k, (p[1] - camera.ty) / camera.k];
function cameraToFit(box, room, maxK = 1) {
const k = Math.min(maxK, room.w / Math.max(1, box.w), room.h / Math.max(1, box.h));
return { k, tx: room.x + room.w / 2 - k * (box.x + box.w / 2), ty: room.y + room.h / 2 - k * (box.y + box.h / 2) };
}
function cameraOnto(fromPts, toPts) {
const k = vec.dist(toPts[0], toPts[1]) / Math.max(1e-6, vec.dist(fromPts[0], fromPts[1]));
const [cx, cy] = centroid(fromPts);
const [tx, ty] = centroid(toPts);
return { k, tx: tx - k * cx, ty: ty - k * cy };
}
function toSvg(clientX, clientY) {
const matrix = cam.getScreenCTM();
if (!matrix) return [clientX, clientY];
const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
return [point.x, point.y];
}
function toClient(x, y) {
const matrix = cam.getScreenCTM();
if (!matrix) return { x, y };
const point = new DOMPoint(x, y).matrixTransform(matrix);
return { x: point.x, y: point.y };
}
function worldBounds(view) {
const [left, top] = fromView([view.left, view.top]);
const [right, bottom] = fromView([view.right, view.bottom]);
return { left, top, right, bottom };
}
function onPointerDown(index, event) {
if (!drag.enabled || active) return;
event.preventDefault();
const group = vertices[index].group;
try { group.setPointerCapture(event.pointerId); } catch { }
const pointer = toSvg(event.clientX, event.clientY);
active = { index, pointerId: event.pointerId, offset: vec.sub(points[index], pointer), moved: false, from: [...points[index]] };
group.classList.add('is-dragging');
svg.classList.add('is-dragging');
clearHint();
audio?.play('vertexPick');
drag.onPick?.(index);
}
function onPointerMove(event) {
if (!active || event.pointerId !== active.pointerId) return;
event.preventDefault();
const bounds = drag.bounds ? worldBounds(drag.bounds) : null;
const wanted = vec.add(toSvg(event.clientX, event.clientY), active.offset);
const constrained = constrainVertex(active.index, wanted, points, bounds);
const { point, snapped } = snapVertex(drag.goal, active.index, constrained, points);
const settled = constrainVertex(active.index, point, points, bounds);
points = points.map((p, i) => (i === active.index ? settled : p));
if (vec.dist(settled, active.from) > 4) active.moved = true;
render();
if (snapped !== lastSnap) {
lastSnap = snapped;
if (snapped && !drag.silentSnaps) {
audio?.play(snapped === 'equal' || snapped === 'equilateral' ? 'snapEqual' : 'snapRight');
sparkleAt(points[active.index], { count: 5 });
}
tri.classList.toggle('is-snapped', Boolean(snapped));
}
drag.onChange?.(measured, { snapped, goalMet: goalMet(drag.goal, measured) });
}
function endDrag(event) {
if (!active || (event && event.pointerId !== active.pointerId)) return;
const { index, moved } = active;
vertices[index].group.classList.remove('is-dragging');
svg.classList.remove('is-dragging');
tri.classList.remove('is-snapped');
active = null;
lastSnap = null;
if (event) drag.onRelease?.(measured, { moved, goalMet: goalMet(drag.goal, measured), index });
}
vertices.forEach((v, index) => {
v.group.addEventListener('pointerdown', (event) => onPointerDown(index, event));
v.group.addEventListener('pointermove', onPointerMove);
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) v.group.addEventListener(type, endDrag);
});
svg.addEventListener('contextmenu', (event) => event.preventDefault());
function clearHint() {
hint?.remove();
hint = null;
for (const v of vertices) v.group.classList.remove('is-hinted');
for (const a of angles) a.group.classList.remove('is-hinted');
}
function currentBounds() { return drag.bounds ? worldBounds(drag.bounds) : null; }
function hintDirection(index) {
const from = points[index];
const target = solutionFor(drag.goal, index, points, currentBounds());
const away = vec.sub(target, from);
return { from, target, dir: vec.length(away) > 24 ? vec.unit(away) : vec.mul(outwardNormal(points, (index + 1) % 3), 1) };
}
function ghostPath(index) {
if (!drag.goal) return null;
const { from, dir } = hintDirection(index);
return [toView(from), toView(vec.add(from, vec.mul(dir, 120)))];
}
function showHint(index) {
clearHint();
const from = points[index];
const { dir } = hintDirection(index);
const start = vec.add(from, vec.mul(dir, 30));
const shaftEnd = vec.add(from, vec.mul(dir, 66));
const ghost = vec.add(from, vec.mul(dir, 102));
const n = vec.perp(dir);
const base = vec.add(from, vec.mul(dir, 64));
const head = [vec.add(from, vec.mul(dir, 84)), vec.add(base, vec.mul(n, 10)), vec.sub(base, vec.mul(n, 10))].map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(' ');
const group = svgEl('g', { class: 'ws-hint' });
group.append(
svgEl('line', { class: 'ws-hint__line', x1: fmt(start[0]), y1: fmt(start[1]), x2: fmt(shaftEnd[0]), y2: fmt(shaftEnd[1]) }),
svgEl('polygon', { class: 'ws-hint__arrow', points: head }),
svgEl('circle', { class: 'ws-hint__ghost', cx: fmt(ghost[0]), cy: fmt(ghost[1]), r: 11 }),
);
fxLayer.appendChild(group);
hint = group;
vertices.forEach((v, i) => v.group.classList.toggle('is-hinted', i === index));
const text = angles[index].label.textContent;
const [lx, ly] = cornerLabelPoint(points, index, text);
const hw = text.length * ANGLE_FONT * 0.29 + 16;
const hh = ANGLE_FONT * 0.5 + 16;
const crossed = Array.from({ length: 13 }, (_, k) => vec.add(from, vec.mul(dir, 30 + k * 7.6)))
.some(([x, y]) => Math.abs(x - lx) < hw && Math.abs(y - ly) < hh);
angles.forEach((a, i) => a.group.classList.toggle('is-hinted', crossed && i === index));
}
function clearChips() {
chips.splice(0).forEach((chip) => chip.remove());
}
function showCountChip(index, text) {
const [x, y] = sideLabelPoint(points, index, 46);
const group = svgEl('g', { class: 'ws-coin', transform: `translate(${fmt(x)} ${fmt(y)})` });
group.append(svgEl('text', { class: 'ws-coin__text', y: 1 }, [document.createTextNode(text)]));
fxLayer.appendChild(group);
chips.push(group);
return playClassAnimation(group, 'is-pop', 500);
}
const isClockwise = () => {
const [p, q, r] = points;
return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
};
function clockwise(indices, { corners = false } = {}) {
const cw = isClockwise();
const top = points.reduce((best, p, i) => (p[1] < points[best][1] ? i : best), 0);
const startSide = cw ? top : (top + 2) % 3;
const order = corners ? [0, 1, 2].map((n) => (cw ? top + n : top - n + 3) % 3) : [0, 1, 2].map((n) => (cw ? startSide + n : startSide - n + 3) % 3);
return order.filter((i) => indices.includes(i));
}
let lightsFreeAt = 0;
let runningUntil = 0;
const lightKeys = new Map();
const lightTimers = new Set();
function queueLight(key, duration, run) {
if (reduced()) return;
const now = performance.now();
const keys = Array.isArray(key) ? key : [key];
if (keys.every((k) => (lightKeys.get(k) ?? 0) > now)) return;
const start = Math.max(now, lightsFreeAt);
lightsFreeAt = start + duration;
keys.forEach((k) => lightKeys.set(k, lightsFreeAt));
const timer = setTimeout(() => {
lightTimers.delete(timer);
runningUntil = performance.now() + duration;
run();
}, start - now);
lightTimers.add(timer);
}
const lightPending = (key) => (lightKeys.get(key) ?? 0) > performance.now();
function cancelLights({ all = false } = {}) {
lightTimers.forEach((timer) => clearTimeout(timer));
lightTimers.clear();
lightKeys.clear();
if (all) {
runningUntil = 0;
fxLayer.querySelectorAll('.ws-trace').forEach((el) => el.remove());
}
lightsFreeAt = Math.max(runningUntil, 0);
}
function traceSide(index, { duration = TRACE_SIDE_MS } = {}) {
queueLight(`side${index}`, duration, () => {
const [a, b] = isClockwise() ? [points[index], points[(index + 1) % 3]] : [points[(index + 1) % 3], points[index]];
runTrace(svgEl('line', { class: 'ws-trace', x1: fmt(a[0]), y1: fmt(a[1]), x2: fmt(b[0]), y2: fmt(b[1]), pathLength: 1 }), duration);
playClassAnimation(sideLabels[index].group, 'is-pulse', 700);
});
}
function traceSidesTogether(indices, { duration = TRACE_SIDE_MS } = {}) {
if (!indices.length) return;
queueLight(indices.map((i) => `side${i}`), duration, () => {
for (const index of indices) {
const [a, b] = isClockwise() ? [points[index], points[(index + 1) % 3]] : [points[(index + 1) % 3], points[index]];
runTrace(svgEl('line', { class: 'ws-trace', x1: fmt(a[0]), y1: fmt(a[1]), x2: fmt(b[0]), y2: fmt(b[1]), pathLength: 1 }), duration);
playClassAnimation(sideLabels[index].group, 'is-pulse', 700);
}
});
}
function traceAngle(index, { duration = TRACE_CORNER_MS } = {}) {
queueLight(`angle${index}`, duration, () => {
let d = cornerArc(points, index);
if (measured.rightAt === index) {
const [p, q, r] = squarePoints(points, index, SQUARE).split(' ');
d = `M ${p} L ${q} L ${r}`;
}
runTrace(svgEl('path', { class: 'ws-trace', d, pathLength: 1 }), duration);
playClassAnimation(angles[index].group, 'is-pulse', 700);
});
}
function runTrace(el, duration) {
el.style.strokeDasharray = '1 1';
el.style.strokeDashoffset = '1';
fxLayer.appendChild(el);
const anim = el.animate?.([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: 0.7 }, { strokeDashoffset: 0, opacity: 0 }],
{ duration, easing: 'cubic-bezier(0.35, 0, 0.35, 1)', fill: 'both' });
(anim?.finished ?? Promise.resolve()).catch(() => {}).finally(() => el.remove());
}
function sparkleAt([x, y], { count = 6 } = {}) {
if (reduced()) return;
const group = svgEl('g', { class: 'ws-sparks', transform: `translate(${fmt(x)} ${fmt(y)})` });
for (let i = 0; i < count; i += 1) {
const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
const distance = 26 + Math.random() * 18;
const dot = svgEl('circle', { class: 'ws-spark', r: 3 + Math.random() * 2 });
dot.style.setProperty('--dx', `${(Math.cos(angle) * distance).toFixed(1)}px`);
dot.style.setProperty('--dy', `${(Math.sin(angle) * distance).toFixed(1)}px`);
group.appendChild(dot);
}
fxLayer.appendChild(group);
setTimeout(() => group.remove(), 700);
}
async function penLine(lines, length, { duration, signal }) {
for (const line of lines) { line.style.strokeDasharray = `${fmt(length)} ${fmt(length)}`; line.style.strokeDashoffset = fmt(length); }
audio?.play('pencil', { seconds: duration / 1000 });
await tween({ duration: reduced() ? 0 : duration, ease: easings.inOutCubic, signal, onUpdate: (t) => {
for (const line of lines) line.style.strokeDashoffset = fmt(length * (1 - t));
} });
for (const line of lines) { line.style.strokeDasharray = ''; line.style.strokeDashoffset = ''; }
}
async function drawIn({ signal } = {}) {
visible = { ...DEFAULT_VISIBLE };
render();
tri.classList.add('is-drawing');
for (const s of sides) setHidden(s.group, true);
for (const v of vertices) setHidden(v.group, true);
for (let i = 0; i < 3; i += 1) {
const v = vertices[i];
setHidden(v.group, false);
playClassAnimation(v.group, 'is-pop', 420);
audio?.play('bolt');
await wait(reduced() ? 0 : 380, signal);
const s = sides[i];
s.tick.classList.add('ws-hidden');
setHidden(s.group, false);
await penLine([s.edge, s.body], measured.px[i], { duration: Math.min(1300, Math.max(800, measured.px[i] * 2.1)), signal });
await wait(reduced() ? 0 : 260, signal);
}
tri.classList.remove('is-drawing');
render();
audio?.play('clank', { variant: 1 });
}
async function morphTo(target, { duration = 800, ease = easings.inOutCubic, signal } = {}) {
const from = points.map((p) => [...p]);
if (reduced() || duration <= 0) {
points = target.map((p) => [...p]);
render();
return;
}
await tween({ duration, ease, signal, onUpdate: (t) => {
points = from.map((p, i) => [p[0] + (target[i][0] - p[0]) * t, p[1] + (target[i][1] - p[1]) * t]);
render();
} });
points = target.map((p) => [...p]);
render();
}
async function measureSide(index, { signal } = {}) {
const a = points[index];
const b = points[(index + 1) % 3];
const [start, end] = b[0] < a[0] - 1 ? [b, a] : [a, b];
const dir = vec.unit(vec.sub(end, start));
const length = vec.dist(start, end);
const n = outwardNormal(points, index);
const s = vec.dot(n, vec.perp(dir)) >= 0 ? 1 : -1;
const OFFSET = 16;
const BLADE = 24;
const GAP = 15;
const TUCK = 6;
const angle = (Math.atan2(dir[1], dir[0]) * 180) / Math.PI;
const origin = vec.add(start, vec.mul(n, OFFSET));
const clipId = `ws-tape-clip-${(clipCount += 1)}`;
const clip = svgEl('clipPath', { id: clipId });
const clipRect = svgEl('rect', { x: -GAP - TUCK, y: -200, width: 0, height: 400 });
clip.appendChild(clipRect);
defs.appendChild(clip);
const group = svgEl('g', { class: 'ws-tape', transform: `translate(${fmt(origin[0])} ${fmt(origin[1])}) rotate(${fmt(angle)})` });
const y0 = s > 0 ? 0 : -BLADE;
const blade = svgEl('g', { 'clip-path': `url(#${clipId})` });
blade.appendChild(svgEl('rect', { class: 'ws-tape__blade', x: -GAP - TUCK, y: y0, width: fmt(length + GAP + TUCK + 4), height: BLADE, rx: 2 }));
blade.appendChild(svgEl('rect', { class: 'ws-tape__shine', x: -GAP - TUCK, y: fmt(y0 + 3), width: fmt(length + GAP + TUCK + 4), height: 4, rx: 2 }));
const cms = Math.floor(length / pxPerCm + 1e-6);
for (let h = 1; h <= cms * 2 + 1; h += 1) {
const x = (h * pxPerCm) / 2;
if (x > length + 0.5) break;
const long = h % 2 === 0;
const len = long ? 11 : 6;
blade.appendChild(svgEl('line', { class: 'ws-tape__tick', x1: fmt(x), x2: fmt(x), y1: 0, y2: fmt(s * len) }));
if (long) blade.appendChild(svgEl('text', { class: 'ws-tape__num', x: fmt(x - 3), y: fmt(s * (BLADE - 8)), 'text-anchor': 'end' }, [document.createTextNode(String(h / 2))]));
}
blade.appendChild(svgEl('line', { class: 'ws-tape__zero', x1: 0, x2: 0, y1: 0, y2: fmt(s * BLADE) }));
const hook = svgEl('rect', { class: 'ws-tape__hook', x: -3, y: fmt(s > 0 ? -6 : -BLADE), width: 7, height: BLADE + 6, rx: 1.5 });
const CASE_H = 54;
const CASE_W = (CASE_H * 237) / 240;
const caseGroup = svgEl('g', { class: 'ws-tape__case', transform: `translate(${-GAP} ${fmt(y0 + BLADE)})` });
caseGroup.appendChild(svgEl('image', { class: 'ws-tape__art', href: 'assets/images/workshop/tape-case.webp', x: fmt(-CASE_W + 1), y: fmt(-CASE_H * 0.9), width: fmt(CASE_W), height: fmt(CASE_H) }));
group.append(blade, hook, caseGroup);
toolLayer.appendChild(group);
const setOut = (w) => { clipRect.setAttribute('width', fmt(w + GAP + TUCK + 2)); hook.setAttribute('x', fmt(w - 3)); };
setOut(0);
sides[index].group.classList.add('is-measuring');
await playClassAnimation(group, 'is-arriving', reduced() ? 0 : 500);
audio?.play('tapeOut', { seconds: 1.5 });
await tween({ duration: reduced() ? 0 : 1500, ease: easings.mechanical, signal, onUpdate: (t) => setOut(length * t) });
setOut(length);
audio?.play('tapeLock');
group.classList.add('is-locked');
await wait(reduced() ? 0 : 600, signal);
audio?.play('tapeIn');
await tween({ duration: reduced() ? 0 : 700, ease: easings.mechanical, signal, onUpdate: (t) => setOut(length * (1 - t)) });
group.classList.add('is-leaving');
await wait(reduced() ? 0 : 350, signal);
group.remove();
clip.remove();
sides[index].group.classList.remove('is-measuring');
visible.sideLabels = [...new Set([...normaliseSet(visible.sideLabels), index])];
render();
audio?.play('measure');
playClassAnimation(sideLabels[index].group, 'is-pop', 600);
await wait(reduced() ? 0 : 650, signal);
}
async function measureAngle(index, { signal } = {}) {
const V = points[index];
const frame = cornerFrame(points, index);
const { theta } = frame;
const e2Of = (u, w) => vec.unit(vec.sub(w, vec.mul(u, vec.dot(u, w))));
const [u, w] = e2Of(frame.u, frame.w)[1] <= e2Of(frame.w, frame.u)[1] ? [frame.u, frame.w] : [frame.w, frame.u];
const e2 = e2Of(u, w);
const adjacent = Math.min(measured.px[index], measured.px[(index + 2) % 3]);
const R = Math.max(72, Math.min(90, adjacent * 0.17));
const at = (phi, r) => vec.add(V, vec.add(vec.mul(u, Math.cos(phi) * r), vec.mul(e2, Math.sin(phi) * r)));
const sweep = vec.cross(u, e2) > 0 ? 1 : 0;
const P = (p) => `${fmt(p[0])} ${fmt(p[1])}`;
const group = svgEl('g', { class: 'ws-protractor' });
const disc = `M ${P(at(0, R))} A ${R} ${R} 0 0 ${sweep} ${P(at(Math.PI, R))} Z`;
const inner = R * 0.5;
group.appendChild(svgEl('path', { class: 'ws-protractor__body', d: disc }));
group.appendChild(svgEl('path', { class: 'ws-protractor__window', d: `M ${P(at(0, inner))} A ${inner} ${inner} 0 0 ${sweep} ${P(at(Math.PI, inner))}` }));
for (let deg = 0; deg <= 180; deg += 5) {
const phi = (deg * Math.PI) / 180;
const len = deg % 30 === 0 ? 12 : deg % 10 === 0 ? 8 : 5;
const p = at(phi, R - 1);
const q = at(phi, R - 1 - len);
group.appendChild(svgEl('line', { class: `ws-protractor__tick${deg % 10 === 0 ? ' is-major' : ''}`, x1: fmt(p[0]), y1: fmt(p[1]), x2: fmt(q[0]), y2: fmt(q[1]) }));
if (deg % 30 === 0 && deg > 0 && deg < 180) {
const t = at(phi, R - 23);
group.appendChild(svgEl('text', { class: 'ws-protractor__num', x: fmt(t[0]), y: fmt(t[1]) }, [document.createTextNode(String(deg))]));
}
}
const base0 = at(0, R + 6);
const base1 = at(Math.PI, R + 6);
group.appendChild(svgEl('line', { class: 'ws-protractor__base', x1: fmt(base0[0]), y1: fmt(base0[1]), x2: fmt(base1[0]), y2: fmt(base1[1]) }));
group.appendChild(svgEl('path', { class: 'ws-protractor__glare', d: `M ${P(at(0.35, R - 6))} A ${R - 6} ${R - 6} 0 0 ${sweep} ${P(at(1.15, R - 6))}` }));
group.appendChild(svgEl('circle', { class: 'ws-protractor__centre', cx: fmt(V[0]), cy: fmt(V[1]), r: 6 }));
const needle = svgEl('line', { class: 'ws-protractor__needle', x1: fmt(V[0]), y1: fmt(V[1]) });
group.append(needle);
toolLayer.appendChild(group);
const a = angles[index];
const setPose = (spin, lift) => {
const off = vec.mul(vec.add(u, e2), -lift);
group.setAttribute('transform', `translate(${fmt(off[0])} ${fmt(off[1])}) rotate(${fmt(spin)} ${fmt(V[0])} ${fmt(V[1])})`);
};
const fromU = u === frame.u;
const markPts = fromU ? points : points.map((p, k) => (k === (index + 1) % 3 ? points[(index + 2) % 3] : k === (index + 2) % 3 ? points[(index + 1) % 3] : p));
const setReading = (phi) => {
const tip = at(phi, R + 10);
needle.setAttribute('x2', fmt(tip[0])); needle.setAttribute('y2', fmt(tip[1]));
const f = Math.max(0.02, Math.min(1, phi / theta));
a.arc.setAttribute('d', cornerArc(markPts, index, CORNER_RADIUS, f));
a.wedge.setAttribute('d', wedgePath(markPts, index, CORNER_RADIUS, f));
};
const rest = at(0, R + 10);
needle.setAttribute('x2', fmt(rest[0])); needle.setAttribute('y2', fmt(rest[1]));
angleClass(a, 'is-measuring', true);
audio?.play('protractorSlide');
if (reduced()) setPose(0, 0);
else {
await tween({ duration: 900, ease: easings.inOutCubic, signal, onUpdate: (t) => {
group.style.opacity = String(Math.min(1, t * 2));
setPose((sweep ? -1 : 1) * 22 * (1 - t), 46 * (1 - t));
} });
}
setPose(0, 0);
audio?.play('tapeLock');
await wait(reduced() ? 0 : 400, signal);
setReading(0);
setHidden(a.arc, false);
setHidden(a.wedge, false);
audio?.play('protractorSweep', { seconds: 1.8 });
await tween({ duration: reduced() ? 0 : 1800, ease: easings.inOutCubic, signal, onUpdate: (t) => setReading(theta * t) });
setReading(theta);
a.arc.setAttribute('d', cornerArc(points, index, CORNER_RADIUS));
a.wedge.setAttribute('d', wedgePath(points, index, CORNER_RADIUS));
await wait(reduced() ? 0 : 900, signal);
await tween({ duration: reduced() ? 0 : 700, ease: easings.inOutCubic, signal, onUpdate: (t) => {
group.style.opacity = String(1 - t);
setPose(0, 36 * t);
} });
group.remove();
angleClass(a, 'is-measuring', false);
visible.angleArcs = [...new Set([...normaliseSet(visible.angleArcs), index])];
visible.angleLabels = [...new Set([...normaliseSet(visible.angleLabels), index])];
render();
audio?.play('measure');
playClassAnimation(a.label, 'is-pop', 520);
await wait(reduced() ? 0 : 600, signal);
}
async function compare90(index, { signal, holdMs = 900 } = {}) {
const V = points[index];
const { u, w } = cornerFrame(points, index);
const e2 = vec.unit(vec.sub(w, vec.mul(u, vec.dot(u, w))));
const R = CORNER_RADIUS * 1.55;
const p1 = vec.add(V, vec.mul(u, R));
const p2 = vec.add(V, vec.mul(e2, R));
const s = SQUARE * 0.6;
const q1 = vec.add(V, vec.mul(u, s));
const q2 = vec.add(q1, vec.mul(e2, s));
const q3 = vec.add(V, vec.mul(e2, s));
const at = vec.add(V, vec.add(vec.mul(e2, R + 26), vec.mul(u, 18)));
const P = (p) => `${fmt(p[0])} ${fmt(p[1])}`;
const group = svgEl('g', { class: 'ws-ref90' });
group.append(
svgEl('path', { class: 'ws-ref90__rays', d: `M ${P(p1)} L ${P(V)} L ${P(p2)}` }),
svgEl('path', { class: 'ws-ref90__square', d: `M ${P(q1)} L ${P(q2)} L ${P(q3)}` }),
svgEl('text', { class: 'ws-ref90__text', x: fmt(at[0]), y: fmt(at[1]) }, [document.createTextNode('90°')]),
);
fxLayer.appendChild(group);
try {
await playClassAnimation(group, 'is-entering', reduced() ? 0 : 420);
await wait(reduced() ? 0 : holdMs, signal);
group.classList.add('is-leaving');
await wait(reduced() ? 0 : 300, signal);
} finally {
group.remove();
}
}
async function showFigures(items, { draw = true, signal, gapMs = 260 } = {}) {
clearFigures();
figures = items.map((item) => {
const drawn = drawTriangleGroup(item.vertices, { stroke: item.stroke ?? 7, labelSize: item.labelSize ?? 26, radius: item.radius ?? 40, ...item });
drawn.group.classList.add('ws-example');
if (draw) drawn.group.classList.add('is-pending');
figLayer.appendChild(drawn.group);
return { ...drawn, item };
});
if (!draw) return figures;
for (const figure of figures) {
for (const line of figure.group.querySelectorAll('.ws-figure__sides line')) {
const i = Number(line.getAttribute('data-index'));
const length = vec.dist(figure.vertices[i], figure.vertices[(i + 1) % 3]);
line.style.strokeDasharray = `${fmt(length)} ${fmt(length)}`;
line.style.strokeDashoffset = fmt(length);
}
}
for (const figure of figures) {
const g = figure.group;
g.classList.remove('is-pending');
g.classList.add('is-drawing');
const lines = [...g.querySelectorAll('.ws-figure__sides line')];
for (let i = 0; i < 3; i += 1) {
const pair = lines.filter((line) => line.getAttribute('data-index') === String(i));
const a = figure.vertices[i];
const b = figure.vertices[(i + 1) % 3];
const length = vec.dist(a, b);
await penLine(pair, length, { duration: Math.min(1100, Math.max(550, length * 2.1)), signal });
}
g.classList.remove('is-drawing');
g.classList.add('is-drawn');
audio?.play('clank', { variant: 1 });
await wait(reduced() ? 0 : Math.max(gapMs, 380), signal);
}
return figures;
}
function clearFigures() {
figLayer.replaceChildren();
figures = [];
}
render();
applyCamera();
return {
get points() { return points.map((p) => [...p]); },
get measured() { return measured; },
setPoints(next) {
points = next.map((p) => [...p]);
render();
},
setVisible(next, { merge = true, instant = false } = {}) {
visible = merge ? { ...visible, ...next } : { ...DEFAULT_VISIBLE, ...next };
if (instant) tri.classList.add('is-instant');
render();
if (instant) requestAnimationFrame(() => requestAnimationFrame(() => tri.classList.remove('is-instant')));
},
get visible() { return { ...visible }; },
setTone(index, tone) {
for (const el of [sides[index].group, sideLabels[index].group]) {
if (tone) el.dataset.tone = tone;
else delete el.dataset.tone;
}
},
setZoom(zoom = 1) {
pxPerCm = PX_PER_CM * zoom;
render();
},
get pxPerCm() { return pxPerCm; },
get basePxPerCm() { return PX_PER_CM; },
get camera() { return { ...camera }; },
moveCamera,
setCamera(target) { camera = { tx: target.tx ?? 0, ty: target.ty ?? 0, k: target.k ?? 1 }; applyCamera(); },
cameraToFit,
cameraOnto,
toView,
fromView,
clearTools() {
toolLayer.replaceChildren();
cancelLights({ all: true });
defs.querySelectorAll("clipPath").forEach((el) => el.remove());
},
clearTones() {
for (const el of [...sides, ...sideLabels]) delete el.group.dataset.tone;
},
traceMs: Object.freeze({ side: TRACE_SIDE_MS, corner: TRACE_CORNER_MS }),
emphasiseSides(indices, { together = false } = {}) {
sides.forEach((s, i) => s.group.classList.toggle('is-emphasis', indices.includes(i)));
sideLabels.forEach((l, i) => l.group.classList.toggle('is-emphasis', indices.includes(i)));
tri.classList.toggle('is-focusing', indices.length > 0);
if (together) traceSidesTogether(indices);
else clockwise(indices).forEach((i) => traceSide(i));
},
emphasiseAngles(indices) {
angles.forEach((a, i) => angleClass(a, 'is-emphasis', indices.includes(i)));
tri.classList.toggle('is-focusing', indices.length > 0);
clockwise(indices, { corners: true }).forEach((i) => traceAngle(i));
},
clearEmphasis() {
cancelLights();
for (const s of sides) s.group.classList.remove('is-emphasis');
for (const l of sideLabels) l.group.classList.remove('is-emphasis');
for (const a of angles) angleClass(a, 'is-emphasis', false);
tri.classList.remove('is-focusing');
},
pulseSide: (i) => traceSide(i),
pulseSideLabel: (i) => (lightPending(`side${i}`) ? undefined : playClassAnimation(sideLabels[i].group, 'is-pulse', 700)),
pulseAngle: (i) => traceAngle(i),
async popQuestionMarks({ signal } = {}) {
for (const i of [0, 2, 1]) {
visible.questionMarks = [...new Set([...normaliseSet(visible.questionMarks), i])];
render();
playClassAnimation(angles[i].query, 'is-pop', 520);
audio?.play('bloop');
await wait(reduced() ? 0 : 340, signal);
}
},
async fadeOut({ signal } = {}) {
if (!visible.sides && !visible.vertices) return;
visible = { ...DEFAULT_VISIBLE, sides: false, vertices: false };
render();
await wait(reduced() ? 0 : 340, signal);
},
drawIn,
morphTo,
measureSide,
measureAngle,
compare90,
showFigures,
clearFigures,
get figures() { return figures; },
focusFigure(keep) {
figures.forEach((f, i) => f.group.classList.toggle('is-receding', i !== keep));
figures[keep]?.group.classList.add('is-focus');
},
showHint,
ghostPath,
clearHint,
showCountChip,
clearChips,
sparkleVertices: () => points.forEach((p) => sparkleAt(p, { count: 4 })),
sparkleVertex: (i) => sparkleAt(points[i], { count: 8 }),
vertexView: (i) => toView(points[i]),
setDrag(next) {
drag = { ...drag, ...next };
if (!drag.bounds) drag.bounds = { left: 50, top: 50, right: width - 50, bottom: height - 40 };
svg.classList.toggle('is-draggable', Boolean(drag.enabled));
if (!drag.enabled && active) endDrag(null);
},
get isDragging() { return Boolean(active); },
async demonstrate(goal, index, { signal, duration = 1700, onPoint = null } = {}) {
const bounds = currentBounds();
const order = [index, ...[0, 1, 2].filter((i) => i !== index)];
for (const i of order) {
const wanted = solutionFor(goal, i, points, bounds);
const constrained = constrainVertex(i, wanted, points, bounds);
const snapped = snapVertex(goal, i, constrained, points).point;
const final = constrainVertex(i, snapped, points, bounds);
const trial = points.map((p, k) => (k === i ? final : p));
if (!goalMet(goal, measure(trial, pxPerCm))) continue;
const from = [...points[i]];
vertices[i].group.classList.add('is-dragging');
onPoint?.(toView(from), 'start');
await wait(reduced() ? 0 : 500, signal);
await tween({ duration: reduced() ? 0 : duration, ease: easings.inOutCubic, signal, onUpdate: (t) => {
points = points.map((p, k) => (k === i ? [from[0] + (final[0] - from[0]) * t, from[1] + (final[1] - from[1]) * t] : p));
render();
onPoint?.(toView(points[i]), 'move');
} });
points = trial;
render();
vertices[i].group.classList.remove('is-dragging');
audio?.play(goal === 'isosceles' || goal === 'equilateral' ? 'snapEqual' : 'snapRight');
onPoint?.(toView(points[i]), 'end');
return i;
}
return -1;
},
toClient,
solutionFor: (goal, index) => solutionFor(goal, index, points, currentBounds()),
centroid: () => centroid(points),
outwardNormal: (i) => outwardNormal(points, i),
box(margin = 0, pts = points) {
const xs = pts.map((p) => p[0]);
const ys = pts.map((p) => p[1]);
return { x: Math.min(...xs) - margin, y: Math.min(...ys) - margin, w: Math.max(...xs) - Math.min(...xs) + margin * 2, h: Math.max(...ys) - Math.min(...ys) + margin * 2 };
},
};
}
return { createTriangleCanvas };
});
__define('js/learning/workshop-widgets.js', function () {
const { buildTriangleFigure, drawTriangleGroup, CARD_ARC_RADIUS } = __require('js/learning/triangle-figure.js');
const { svgEl } = __require('js/learning/triangle-draw.js');
const { playClassAnimation, prefersReducedMotion } = __require('js/core/motion.js');
const WIDGET_IMAGES = ['btn-uiPrimary', 'btn-uiNav', 'btn-uiSuccess', 'btn-uiDanger', 'card-frame-v2', 'sort-bin', 'tape-case']
.map((name) => `assets/images/workshop/${name}.webp`);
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
function boxIn(host, el) {
const h = host.getBoundingClientRect();
const k = h.width / (host.offsetWidth || 1) || 1;
const r = el.getBoundingClientRect();
return { left: (r.left - h.left) / k, top: (r.top - h.top) / k, width: r.width / k, height: r.height / k, cx: (r.left + r.width / 2 - h.left) / k, cy: (r.top + r.height / 2 - h.top) / k };
}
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
function createPillButton({ overlayEl, text, tone = 'check', at = {}, onPress, enabled = true }) {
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
function createBadge({ overlayEl, text, tone, at }) {
const badge = element('div', `ws-badge ws-badge--${tone}`, escapeHtml(text));
const { center = false, ...where } = at ?? {};
place(badge, where);
if (center) badge.classList.add('ws-badge--centred');
overlayEl.appendChild(badge);
enter(badge, 'is-entering', 560);
return { element: badge, remove: () => leave(badge), pulse: () => playClassAnimation(badge, 'is-pulse', 700) };
}
function createPraise({ overlayEl, text, at }) {
const chip = element('div', 'ws-praise', escapeHtml(text));
const { center = false, ...where } = at ?? {};
place(chip, where);
if (center) chip.classList.add('ws-praise--centred');
overlayEl.appendChild(chip);
enter(chip, 'is-entering', 560);
return { element: chip, remove: () => leave(chip) };
}
function createOptions({ overlayEl, prompt, options, audio, onSelect, at = {}, layout = 'row', hostEl = overlayEl }) {
const root = element('div', `ws-options ws-options--${layout}`);
root.setAttribute('role', 'radiogroup');
root.setAttribute('aria-label', prompt);
place(root, at);
if (layout === 'row' && at.left === undefined) root.classList.add('ws-options--centred');
let enabled = true;
const buttons = options.map((option, index) => {
const button = element('button', `ws-option ws-interactive${option.length > 14 ? ' ws-option--long' : ''}`, `<span class="ws-option__text">${escapeHtml(option)}</span>`);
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
button.disabled = true;
},
markCorrect(option) {
const button = find(option);
for (const b of buttons) b.classList.remove('is-selected');
button?.classList.add('is-correct');
buttons.forEach((b) => { b.disabled = true; });
return button;
},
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
function createTagDock({ overlayEl, at = {} }) {
const dock = element('div', 'ws-dock');
place(dock, at);
overlayEl.appendChild(dock);
return {
element: dock,
get tags() { return [...dock.querySelectorAll('.ws-tag')]; },
async adopt(tag) {
const before = tag.getBoundingClientRect();
dock.appendChild(tag);
await flipFrom(tag, before, 520);
return tag;
},
add(text, tone) {
const tag = element('div', `ws-tag ws-tag--${tone ?? 'plain'}`, escapeHtml(text));
tag.dataset.option = text;
dock.appendChild(tag);
enter(tag, 'is-entering', 420);
return tag;
},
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
function createMultiGrid({ overlayEl, cards, audio, onChange }) {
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
const figure = buildTriangleFigure(card.spec, { width: 302, height: 330, pad: 12, maxScale: Infinity, labels: 'angles', arcs: true, square: true, stroke: 4, labelSize: 24, radius: CARD_ARC_RADIUS });
button.append(figure.svg);
place(button, { left: 35 + index * 380, top: 92 });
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
const POP_GAP = 170;
buttons.forEach((_, i) => setTimeout(() => audio?.play('pop', { pitch: 2 ** ((2 * i) / 12) }), reduced() ? 0 : 120 + i * POP_GAP));
const entered = enter(root, 'is-entering', reduced() ? 0 : 560 + (buttons.length - 1) * POP_GAP + 60);
return {
element: root,
buttons,
entered,
get selection() { return new Set(selection); },
setEnabled(value) { enabled = Boolean(value); root.classList.toggle('is-locked', !enabled); },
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
function sortLayout(cardCount, binCount, width = 1560) {
const CARD = 318;
const GAP = 40;
const TRAY = 440;
const TRAY_GAP = 56;
const rowLeft = Math.round((width - (cardCount * CARD + (cardCount - 1) * GAP)) / 2);
const traysLeft = Math.round((width - (binCount * TRAY + (binCount - 1) * TRAY_GAP)) / 2);
return {
card: CARD,
tray: TRAY,
cards: Array.from({ length: cardCount }, (_, i) => ({ left: rowLeft + i * (CARD + GAP), top: 28 })),
trays: Array.from({ length: binCount }, (_, i) => ({ left: traysLeft + i * (TRAY + TRAY_GAP), top: 436 })),
};
}
function makeDraggable(node, { hostEl, onStart, onMove, onEnd, enabled }) {
let drag = null;
node.addEventListener('pointerdown', (event) => {
if (!enabled() || drag) return;
event.preventDefault();
try { node.setPointerCapture(event.pointerId); } catch { }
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
function createSortBoard({ overlayEl, cards, bins, audio, onDrop, onAllSorted }) {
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
const figure = buildTriangleFigure(card.spec, { width: CARD - 52, height: CARD - 48, pad: 6, labels: 'sides', ticks: true, stroke: 5, labelSize: 23 });
node.append(figure.svg);
place(node, { ...layout.cards[index], width: CARD, height: CARD });
makeDraggable(node, {
hostEl: overlayEl,
enabled: () => enabled && !sorted.has(card.id),
onStart: () => { node.classList.add('is-dragging'); audio?.play('vertexPick'); },
onMove: (dx, dy, event) => {
node.style.translate = `${dx}px ${dy}px`;
const over = trayUnder(node, event);
trays.forEach((t) => t.classList.toggle('is-over', t === over));
},
onEnd: (moved, event) => {
node.classList.remove('is-dragging');
const over = moved ? trayUnder(node, event) : null;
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
function trayUnder(node, event = null) {
if (event) {
const hit = trays.find((t) => { const b = t.getBoundingClientRect(); return event.clientX > b.left && event.clientX < b.right && event.clientY > b.top - 30 && event.clientY < b.bottom; });
if (hit) return hit;
}
const r = node.getBoundingClientRect();
let best = null;
let bestArea = r.width * r.height * 0.2;
for (const t of trays) {
const b = t.getBoundingClientRect();
const area = Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top));
if (area > bestArea) { best = t; bestArea = area; }
}
return best;
}
function select(id) {
if (!enabled || sorted.has(id)) return;
audio?.play('uiTap');
selected = selected === id ? null : id;
cardEls.forEach((c) => c.classList.toggle('is-selected', c.dataset.card === selected));
root.classList.toggle('is-choosing', Boolean(selected));
}
function settle(id, binId) {
const node = cardEl(id);
const tray = trayOf(binId);
sorted.add(id);
node.classList.remove('is-selected', 'is-dragging');
const inBin = [...sorted].filter((c) => cards.find((x) => x.id === c)?.answer === binId);
const inTray = inBin.length - 1;
const total = cards.filter((x) => x.answer === binId).length;
const t = boxIn(overlayEl, tray);
const rowLeft = t.left + (t.width - (inBin.length * 104 + (inBin.length - 1) * 14)) / 2;
node.style.translate = '';
node.classList.add('is-sorted');
inBin.forEach((c, n) => place(cardEl(c), { left: Math.round(rowLeft + n * 118), top: Math.round(t.top + 14), width: 104, height: 104 }));
node.disabled = true;
tray.classList.add('is-receiving');
setTimeout(() => tray.classList.remove('is-receiving'), 520);
if (inTray + 1 === total) setTimeout(() => { tray.classList.add('is-complete'); audio?.play('sparkle'); }, reduced() ? 0 : 420);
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
const dealMs = Math.max(620 + (cards.length - 1) * 120, 300 + (bins.length - 1) * 90 + 460) + 60;
const entered = enter(root, 'is-entering', reduced() ? 0 : dealMs);
return {
element: root,
entered,
get sorted() { return new Set(sorted); },
setEnabled(value) { enabled = Boolean(value); root.classList.toggle('is-locked', !enabled); },
async assist(id, binId, { hand } = {}) {
const node = cardEl(id);
const from = boxIn(overlayEl, node);
const to = boxIn(overlayEl, trayOf(binId));
if (hand) await hand.drag([from.cx, from.cy], [to.cx, to.cy - 20]);
audio?.play('stamp');
settle(id, binId);
if (sorted.size === cards.length) onAllSorted?.();
},
ghostPath() {
const card = cards.find((c) => !sorted.has(c.id));
if (!card) return null;
const a = boxIn(overlayEl, cardEl(card.id));
const b = boxIn(overlayEl, trayOf(bins.find((x) => x.id !== card.answer).id));
return { figure: cardEl(card.id).querySelector('svg'), from: [a.cx, a.cy], to: [b.cx, b.cy - 20] };
},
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
function createLabelBoard({ overlayEl, shapes, tags, audio, onPlace, onComplete }) {
const root = element('div', 'ws-label');
let enabled = true;
let selected = null;
const placed = new Map();
const W = 690;
const H = 496;
const lefts = [70, 800];
const boards = shapes.map((shape, index) => {
const card = element('button', 'ws-label-card ws-interactive');
card.type = 'button';
card.dataset.shape = shape.id;
card.setAttribute('aria-label', `Triangle ${shape.id}`);
const figure = buildTriangleFigure(shape.spec, { width: W - 56, height: 386, pad: 22, maxScale: 120, labels: 'both', ticks: true, arcs: true, square: true, stroke: 5, labelSize: 25, radius: CARD_ARC_RADIUS });
const slots = element('div', 'ws-label-card__slots', '<span class="ws-slot" data-by="sides"></span><span class="ws-slot" data-by="angles"></span>');
card.append(figure.svg, slots);
place(card, { left: lefts[index], top: 20, width: W, height: H });
card.addEventListener('click', () => { if (enabled && selected) drop(selected, shape.id); });
root.appendChild(card);
return card;
});
const boardOf = (id) => boards.find((b) => b.dataset.shape === id);
const tray = element('div', 'ws-label-tray');
root.appendChild(tray);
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
const entered = enter(root, 'is-entering', reduced() ? 0 : 460 + (tagEls.length - 1) * 80 + 60);
return {
element: root,
entered,
setEnabled(value) { enabled = Boolean(value); root.classList.toggle('is-locked', !enabled); },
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
const BRIDGE_PLAN = Object.freeze({ top: 4, scale: 0.96, bottom: 383, cardsTop: 398, roomy: { scale: 0.74, cardsTop: 304 } });
function createBridgeDrawing({ overlayEl }) {
const G = { deckY: 672, left: 224, right: 1696, end: 216, equal: 412 };
const topY = G.deckY - (G.equal * Math.sqrt(3)) / 2;
const S = 0.9;
const X = (x) => 780 + (x - (G.left + G.right) / 2) * S;
const Y = (y) => 356 + (y - G.deckY) * S;
const centre = (G.left + G.right) / 2;
const mir = ([x, y]) => [2 * centre - x, y];
const B0 = [G.left, G.deckY]; const B1 = [G.left + G.end, G.deckY]; const B2 = [B1[0] + G.equal, G.deckY];
const T0 = [(B0[0] + B1[0]) / 2, G.deckY - 147]; const T1 = [(B1[0] + B2[0]) / 2, topY]; const T2 = [centre, topY];
const along = ([x1, y1], [x2, y2], x) => [x, y1 + ((x - x1) / (x2 - x1)) * (y2 - y1)];
const N = {
B0, B1, B2, B3: mir(B2), B4: mir(B1), B5: mir(B0), T0, T1, T2, T3: mir(T1), T4: mir(T0),
M0: [T0[0], G.deckY], M1: [T1[0], G.deckY], M2: [T2[0], G.deckY], M3: [mir(T1)[0], G.deckY], M4: [mir(T0)[0], G.deckY],
P1: along(T0, T1, B1[0]), Q2: [B2[0], topY],
};
N.P4 = mir(N.P1); N.Q3 = mir(N.Q2);
const V = (name) => [X(N[name][0]), Y(N[name][1])];
const STAGES = [
{ kind: 'isosceles', members: ['B0-B2', 'B2-B3', 'B3-B5', 'B2-T2', 'T2-B3'], panels: [['B2', 'T2', 'B3']], explain: 0 },
{ kind: 'equilateral', members: ['B1-T1', 'T1-B2', 'B3-T3', 'T3-B4'], panels: [['B1', 'T1', 'B2'], ['B3', 'T3', 'B4']], explain: 0 },
{ kind: 'scalene', members: ['T1-T2'], panels: [['T1', 'B2', 'T2']], explain: 0 },
{ kind: 'acute', members: ['T2-T3', 'B0-T0', 'T0-B1', 'B5-T4', 'T4-B4'], panels: [['T2', 'B3', 'T3'], ['B4', 'T4', 'B5'], ['B0', 'T0', 'B1']], explain: 0 },
{ kind: 'right', members: ['T0-M0', 'T1-M1', 'T2-M2', 'T3-M3', 'T4-M4', 'B2-Q2', 'B3-Q3'], panels: [['M1', 'B2', 'T1'], ['B1', 'M1', 'T1'], ['T3', 'Q3', 'B3'], ['B3', 'M3', 'T3']], explain: 1 },
{ kind: 'obtuse', members: ['P1-T1', 'T0-P1', 'P4-T3', 'T4-P4', 'B1-P1', 'B4-P4'], panels: [['P4', 'B4', 'T3'], ['P1', 'B1', 'T1']], explain: 1 },
];
const svg = svgEl('svg', { class: 'ws-bridge', viewBox: '0 0 1560 640', 'aria-hidden': 'true' });
const P = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
const deck = Y(G.deckY);
const xL = X(G.left);
const xR = X(G.right);
const ground = svgEl('g', { class: 'ws-bridge__ground' });
const water = deck + 36;
const floor = deck + 66;
let wave = `M ${xL + 20} ${water}`;
for (let x = xL + 20; x < xR - 20; x += 40) wave += ` q 10 -7 20 0 t 20 0`;
ground.append(
svgEl('path', { class: 'ws-bridge__pool', d: `${wave} L ${xR - 20} ${floor} L ${xL + 20} ${floor} Z` }),
svgEl('path', { class: 'ws-bridge__water', d: wave }),
svgEl('path', { class: 'ws-bridge__bank', d: `M 36 ${deck + 12} L ${xL + 12} ${deck + 12} L ${xL + 28} ${floor + 4} L 36 ${floor + 4} Z` }),
svgEl('path', { class: 'ws-bridge__bank', d: `M 1524 ${deck + 12} L ${xR - 12} ${deck + 12} L ${xR - 28} ${floor + 4} L 1524 ${floor + 4} Z` }),
);
for (const n of ['B1', 'M2', 'B4']) {
const x = V(n)[0];
ground.appendChild(svgEl('rect', { class: 'ws-bridge__pier', x: (x - 18).toFixed(1), y: (deck + 12).toFixed(1), width: 36, height: (floor - deck - 12).toFixed(1), rx: 3 }));
}
ground.appendChild(svgEl('rect', { class: 'ws-bridge__slab', x: (xL - 8).toFixed(1), y: (deck + 2).toFixed(1), width: (xR - xL + 16).toFixed(1), height: 11, rx: 3 }));
const fills = svgEl('g', { class: 'ws-bridge__fills' });
const groups = STAGES.map((stage) => ({
...stage,
els: stage.panels.map((names) => {
const el = svgEl('polygon', { class: `ws-bridge__panel ws-bridge__panel--${stage.kind}`, points: names.map((n) => P(V(n))).join(' ') });
fills.appendChild(el);
return el;
}),
}));
const names = Object.keys(N);
function joints(a, b) {
const [ax, ay] = N[a];
const dx = N[b][0] - ax;
const dy = N[b][1] - ay;
const len2 = dx * dx + dy * dy;
return names
.map((n) => ({ n, t: ((N[n][0] - ax) * dx + (N[n][1] - ay) * dy) / len2, off: Math.abs((N[n][0] - ax) * dy - (N[n][1] - ay) * dx) / Math.sqrt(len2) }))
.filter((j) => j.t > -1e-6 && j.t < 1 + 1e-6 && j.off < 0.5)
.sort((p, q) => p.t - q.t)
.map((j) => j.n);
}
const members = svgEl('g', { class: 'ws-bridge__members' });
const pieces = new Map();
function piecesOf(a, b) {
const js = joints(a, b);
return js.slice(1).map((n, k) => {
const m = js[k];
const key = [m, n].sort().join('|');
if (!pieces.has(key)) {
const [p, q] = [V(m), V(n)];
const line = svgEl('line', { class: 'ws-bridge__member', x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: q[0].toFixed(1), y2: q[1].toFixed(1) });
const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
line.style.strokeDasharray = `${length} ${length}`;
line.style.strokeDashoffset = String(length);
line.style.opacity = '0';
members.appendChild(line);
pieces.set(key, { line, length, ends: [m, n], drawn: false });
}
return pieces.get(key);
});
}
const memberIds = STAGES.flatMap((stage) => stage.members);
memberIds.forEach((id) => piecesOf(...id.split('-')));
const nodes = svgEl('g', { class: 'ws-bridge__nodes' });
const nodeEls = {};
for (const name of names) {
const [x, y] = V(name);
nodeEls[name] = svgEl('circle', { class: 'ws-bridge__node', cx: x.toFixed(1), cy: y.toFixed(1), r: 6 });
nodes.appendChild(nodeEls[name]);
}
const notes = svgEl('g', { class: 'ws-bridge__notes' });
svg.append(ground, fills, members, nodes, notes);
const view = { s: 1, tx: 0, ty: 0 };
function setView(k) {
Object.assign(view, { s: k, tx: 780 * (1 - k), ty: BRIDGE_PLAN.top - 31 * k });
svg.style.transformOrigin = '0 0';
svg.style.transform = `translate(${view.tx.toFixed(1)}px, ${view.ty.toFixed(1)}px) scale(${k})`;
}
setView(BRIDGE_PLAN.scale);
overlayEl.appendChild(svg);
const toOverlay = ([x, y]) => [view.tx + x * view.s, view.ty + y * view.s];
const wait = (ms) => new Promise((r) => setTimeout(r, reduced() ? 0 : ms));
const setNode = (name) => nodeEls[name].classList.add('is-set');
async function pencil(list, { audio, ms }) {
const todo = list.filter((p) => !p.drawn);
for (const p of todo) {
p.drawn = true;
p.line.style.opacity = '';
p.ends.forEach(setNode);
if (reduced()) { p.line.style.strokeDashoffset = '0'; continue; }
p.line.animate([{ strokeDashoffset: p.length }, { strokeDashoffset: 0 }], { duration: ms * 1.6, easing: 'ease-in-out', fill: 'forwards' });
audio?.play('pencil', { seconds: ms / 1000 });
await wait(ms);
}
await wait(todo.length ? ms * 1.6 : 0);
for (const p of todo) { p.line.style.strokeDasharray = ''; p.line.style.strokeDashoffset = ''; p.line.getAnimations?.().forEach((a) => a.cancel()); }
if ([...pieces.values()].every((p) => p.drawn)) svg.classList.add('is-drawn');
}
const panelPieces = (g) => g.panels.flatMap(([a, b, c]) => [...piecesOf(a, b), ...piecesOf(b, c), ...piecesOf(c, a)]);
const groupOf = (kind) => groups.find((g) => g.kind === kind);
function focus(kind) {
groups.forEach((g) => g.els.forEach((el) => el.classList.toggle('is-lit', g.kind === kind)));
groupOf(kind)?.els.forEach((el) => playClassAnimation(el, 'is-flash', 600));
}
const explained = (g) => g.panels[g.explain].map(V);
const centroidOf = (pts) => pts.reduce((acc, p) => [acc[0] + p[0] / 3, acc[1] + p[1] / 3], [0, 0]);
const PX_PER_M = (G.equal * S) / 21;
const ANGLE_KINDS = ['acute', 'right', 'obtuse'];
return {
element: svg,
async draw({ audio, perMemberMs = 120 } = {}) {
for (const id of memberIds) await pencil(piecesOf(...id.split('-')), { audio, ms: perMemberMs });
},
drawKind: (kind, { audio, ms = 190 } = {}) => pencil(panelPieces(groupOf(kind)), { audio, ms }),
drawRest: ({ audio, ms = 130 } = {}) => pencil([...pieces.values()], { audio, ms }),
focus,
async setScale(k, { ms = 700 } = {}) {
svg.style.transition = reduced() || !ms ? 'none' : `transform ${ms}ms cubic-bezier(0.3, 0.9, 0.3, 1)`;
setView(k);
await wait(ms);
svg.style.transition = '';
},
pointOf: (kind) => toOverlay(centroidOf(explained(groupOf(kind)))),
explain(kind) {
notes.replaceChildren();
const byAngles = ANGLE_KINDS.includes(kind);
const drawn = drawTriangleGroup(explained(groupOf(kind)), {
labels: byAngles ? 'angles' : 'sides', ticks: !byAngles, arcs: byAngles, square: true,
stroke: 7, labelSize: 30, radius: 46, pxPerCm: PX_PER_M, unit: 'm', className: `ws-bridge__note ws-bridge__note--${kind}`,
});
notes.appendChild(drawn.group);
const marks = [...drawn.group.querySelectorAll('.ws-figure__marks > *, .ws-figure__tick')];
const values = [...drawn.group.querySelectorAll('.ws-figure__label')];
[...marks, ...values].forEach((el) => el.classList.add('ws-note-part'));
return {
async reveal({ audio, gapMs = 240 } = {}) {
marks.forEach((el) => el.classList.add('is-shown'));
for (const el of values) {
if (!drawn.group.isConnected) return;
el.classList.add('is-shown');
audio?.play('bloop');
await wait(gapMs);
}
},
fade() {
if (!drawn.group.isConnected) return;
drawn.group.classList.add('is-fading');
setTimeout(() => drawn.group.remove(), reduced() ? 0 : 360);
},
};
},
remove: () => leave(svg, 400),
};
}
function createRecapBoard({ overlayEl, items, top = BRIDGE_PLAN.cardsTop, onTap = null }) {
const root = element('div', 'ws-recap');
const W = 232;
const H = 224;
const GAP = 16;
const left0 = Math.round((1560 - (items.length * W + (items.length - 1) * GAP)) / 2);
const box = (index) => ({ left: left0 + index * (W + GAP), top, width: W, height: H });
const cards = items.map((item, index) => {
const card = element('button', `ws-recap-card ws-recap-card--${item.tone}`);
card.type = 'button';
card.disabled = true;
card.dataset.kind = item.tone;
card.setAttribute('aria-label', `${item.name}. ${item.text}`);
const figure = buildTriangleFigure(item.spec, {
width: W - 44, height: 144, pad: 2, labels: item.labels, ticks: item.labels === 'sides', arcs: item.labels === 'angles',
square: true, stroke: 4, labelSize: 19, radius: 24,
});
figure.svg.classList.add('ws-recap-card__figure');
const name = element('span', 'ws-tag ws-recap-card__name', `<i class="ws-recap-card__swatch"></i>${escapeHtml(item.name)}`);
card.append(figure.svg, name);
place(card, box(index));
card.hidden = true;
card.addEventListener('click', () => { if (!card.disabled) { squashCard(card); onTap?.(index); } });
root.appendChild(card);
return card;
});
const squashCard = (card) => playClassAnimation(card, 'is-tapped', 300);
overlayEl.appendChild(root);
return {
element: root,
cards,
async collect(i, from) {
const card = cards[i];
const b = box(i);
card.hidden = false;
card.classList.add('is-collected');
if (reduced()) return;
const dx = from[0] - (b.left + W / 2);
const dy = from[1] - (b.top + H / 2);
const anim = card.animate([
{ transform: `translate(${dx}px, ${dy}px) scale(0.2)`, opacity: 0 },
{ transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 1, offset: 0.2 },
{ transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(0.8) rotate(-4deg)`, opacity: 1, offset: 0.6 },
{ transform: 'none', opacity: 1 },
], { duration: 760, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' });
await anim.finished.catch(() => {});
playClassAnimation(card, 'is-landed', 420);
},
collectAll() { cards.forEach((c) => { c.hidden = false; c.classList.add('is-collected'); }); },
light(i) {
root.classList.add('is-focused');
cards.forEach((c, k) => c.classList.toggle('is-lit', k === i));
},
unlight() { root.classList.remove('is-focused'); cards.forEach((c) => c.classList.remove('is-lit')); },
async hop() {
cards.forEach((c, k) => setTimeout(() => playClassAnimation(c, 'is-hop', 520), reduced() ? 0 : k * 90));
await new Promise((r) => setTimeout(r, reduced() ? 0 : cards.length * 90 + 520));
},
async moveTo(to, { ms = 700 } = {}) {
root.style.transition = reduced() || !ms ? 'none' : `transform ${ms}ms cubic-bezier(0.3, 0.9, 0.3, 1)`;
root.style.transform = `translateY(${to - top}px)`;
await new Promise((r) => setTimeout(r, reduced() ? 0 : ms));
root.style.transition = '';
},
setTappable(on) { root.classList.toggle('is-tappable', on); cards.forEach((c) => { c.disabled = !on; }); },
remove: () => leave(root, 400),
};
}
const HAND_SVG = `<svg class="ws-ghost__hand" viewBox="-4 -4 76 90" aria-hidden="true"><path d="M20 7c0-3.6 2.9-6.5 6.5-6.5S33 3.4 33 7v25.5l3.4-1.3c3.2-1.2 6.8.3 8.1 3.4l.3.7 2.7-1c3.2-1.1 6.7.4 8 3.6l.4 1 2-.6c3.3-1 6.8.8 7.8 4.1.2.7.3 1.4.3 2.1V58c0 11.6-9.4 21-21 21h-6.4c-7.8 0-15-4.3-18.6-11.3L2.6 47.4c-1.6-3.1-.4-6.9 2.7-8.5 2.8-1.5 6.2-.7 8.1 1.8L20 49V7z" fill="#F7F1E4" stroke="#233F54" stroke-width="3.2" stroke-linejoin="round"/><path d="M33 33v12M45 35v10M55 38v8" stroke="#233F54" stroke-width="2.6" stroke-linecap="round" opacity=".55"/></svg>`;
function createGhostHand({ hostEl }) {
const root = element('div', 'ws-ghost', `<span class="ws-ghost__card"></span><span class="ws-ghost__dot"></span>${HAND_SVG}`);
const cardEl = root.querySelector('.ws-ghost__card');
root.hidden = true;
hostEl.appendChild(root);
let anim = null;
const at = ([x, y], extra = {}) => ({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, ...extra });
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
drag(from, ...path) {
return play(dragFrames([from, ...path]), 1100 + 650 * path.length, { pressed: true });
},
carry(figure, from, ...path) {
cardEl.replaceChildren(...(figure ? [figure.cloneNode(true)] : []));
return play(dragFrames([from, ...path]), 1100 + 650 * path.length, { pressed: true, carrying: true });
},
point(points) {
if (!points.length) return Promise.resolve();
const step = 0.8 / points.length;
const frames = [at(points[0], { opacity: 0, offset: 0 })];
points.forEach((p, i) => { frames.push(at(p, { opacity: 1, offset: 0.08 + step * i })); frames.push(at([p[0], p[1] + 10], { opacity: 1, offset: 0.08 + step * i + step * 0.45 })); });
frames.push(at(points[points.length - 1], { opacity: 0, offset: 1 }));
return play(frames, 900 * points.length + 600);
},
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
return { WIDGET_IMAGES, createPillButton, createBadge, createPraise, createOptions, createTagDock, createMultiGrid, sortLayout, createSortBoard, createLabelBoard, BRIDGE_PLAN, createBridgeDrawing, createRecapBoard, createGhostHand };
});
__define('js/learning/learning-flow.js', function () {
const { LEARNING_SCREENS, LEARNING_COPY, SHAPE_TAGS } = __require('js/learning/learning-content.js');
const { layoutFromSpec, goalMet, measure, snapVertex, solutionFor } = __require('js/learning/triangle-model.js');
const { fitRow } = __require('js/learning/triangle-figure.js');
const { sideLabelPoint, outwardNormal } = __require('js/learning/triangle-draw.js');
const { createPillButton, createBadge, createPraise, createOptions, createTagDock, createMultiGrid, createSortBoard, createLabelBoard, createBridgeDrawing, createGhostHand, createRecapBoard, BRIDGE_PLAN } = __require('js/learning/workshop-widgets.js');
const { createSequenceScope, wait, isAbortError, prefersReducedMotion } = __require('js/core/motion.js');
const { burst, burstOn, rain, squash, createStreak } = __require('js/learning/workshop-juice.js');
const VIEW = Object.freeze({ width: 1560, height: 640 });
const ROOM = Object.freeze({
open: { x: 150, y: 4, w: 1260, h: 636 },
center: { x: 150, y: 4, w: 1260, h: 505 },
drag: { x: 150, y: 4, w: 1260, h: 600 },
stack: { x: 150, y: 0, w: 1260, h: 495 },
side: { x: 24, y: 4, w: 900, h: 624 },
classic: { x: 150, y: 0, w: 1260, h: 505 },
classicDock: { x: 150, y: 0, w: 1260, h: 425 },
});
const MAX_ZOOM = 1.6;
const ANSWER_TOP = VIEW.height - 96;
const PLATE_TOP = ANSWER_TOP - 78;
const LABEL_MARGIN = 62;
const PROTRACTOR_ROOM = 100;
const WORLD_CENTRE = Object.freeze({ cx: 780, cy: 320 });
const DRAG_BOUNDS = Object.freeze({ left: 70, top: 24, right: VIEW.width - 70, bottom: VIEW.height - 70 });
const COLUMN = Object.freeze({ left: 960, top: 96 });
const SIDE_ORDER = [0, 2, 1];
const CORNER_ORDER = [0, 2, 1];
const FAIL_LIMIT = 3;
const DRAG_FAIL_LIMIT = 2;
const EXPLAIN_CUE = Object.freeze({ isosceles: 'same length', equilateral: 'same length', right: 'square corner', obtuse: 'wider' });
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
function createLearningFlow({ board, canvas, audio, fx, gameState, qa = false, manual: manualAtStart = false }) {
let manual = manualAtStart;
const scope = createSequenceScope();
let index = 0;
let stopped = false;
let pending = null;
let resolveNext = null;
const listeners = new Set();
const notify = () => { for (const fn of listeners) fn(); };
let current = null;
let state = 'ENTERING';
let feedbackState = 'ready';
let prepared = null;
let live = {};
let dock = null;
let plan = null;
let replays = 0;
const results = {};
const reduced = () => prefersReducedMotion();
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
async function clearOverlay({ keepDock = false, keep = [] } = {}) {
stopGhost();
const children = [...board.overlayEl.children].filter((child) => !(keepDock && dock && child === dock.element) && !keep.includes(child));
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
const OPEN_KINDS = new Set(['draw', 'count', 'measureSides', 'measureAngles', 'compare90']);
const roomOf = (screen) => {
if (screen.layout === 'classic' && screen.kind === 'classify' && screen.step === 'angles') return ROOM.classicDock;
return ROOM[screen.layout] ?? (OPEN_KINDS.has(screen.kind) ? ROOM.open : screen.kind === 'drag' ? ROOM.drag : ROOM.center);
};
const nextScreen = (screen) => LEARNING_SCREENS[LEARNING_SCREENS.indexOf(screen) + 1] ?? screen.next ?? {};
const nextRoom = (screen) => roomOf(nextScreen(screen));
function inkBox(pts, screen) {
const tri = pts.slice(0, 3);
const xs = [];
const ys = [];
const add = (x, y, hw, hh) => { xs.push(x - hw, x + hw); ys.push(y - hh, y + hh); };
tri.forEach(([x, y]) => add(x, y, 22, 22));
for (let i = 0; i < 3; i += 1) {
const n = outwardNormal(tri, i);
const nx = Math.abs(n[0]);
const [lx, ly] = sideLabelPoint(tri, i, 34 + Math.abs(n[1]) * 18 + nx * (1 - nx) * 57);
add(lx + n[0] * 57, ly, 60, 22);
}
pts.slice(3).forEach(([x, y]) => add(x, y, 60, 60));
if (screen?.kind === 'measureAngles') tri.forEach(([x, y]) => { xs.push(x - PROTRACTOR_ROOM, x + PROTRACTOR_ROOM); ys.push(y - PROTRACTOR_ROOM); });
if (screen?.kind === 'measureSides') tri.forEach(([x, y]) => add(x, y, LABEL_MARGIN + 24, LABEL_MARGIN));
const mid = (Math.min(...tri.map((p) => p[0])) + Math.max(...tri.map((p) => p[0]))) / 2;
const half = Math.max(mid - Math.min(...xs), Math.max(...xs) - mid);
const y = Math.min(...ys);
return { x: mid - half, y, w: half * 2, h: Math.max(...ys) - y };
}
function cameraFor(room, pts = canvas.points, screen = current) {
return canvas.cameraToFit(inkBox(pts, screen), room, MAX_ZOOM);
}
async function makeRoomUnder() {
const to = cameraFor(ROOM.center);
const at = canvas.camera;
if (Math.abs(at.k - to.k) < 0.004 && Math.abs(at.tx - to.tx) < 1 && Math.abs(at.ty - to.ty) < 1) return;
await canvas.moveCamera(to, { duration: 900, signal: signal() });
}
function framed(screen, pts) {
if (screen.kind !== 'drag' || !screen.goal) return pts;
const target = solutionFor(screen.goal, screen.hintVertex ?? 0, pts, null);
return target && Number.isFinite(target[0]) && Number.isFinite(target[1]) ? [...pts, target] : pts;
}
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
await canvas.fadeOut({ signal: signal() });
canvas.clearFigures();
canvas.setCamera({ k: 1, tx: 0, ty: 0 });
return;
}
const room = roomOf(screen);
prepared = 'new';
const shown = canvas.visible.sides;
const sameShape = () => {
const lengths = (p) => [0, 1, 2].map((i) => Math.hypot(p[(i + 1) % 3][0] - p[i][0], p[(i + 1) % 3][1] - p[i][1])).sort((x, y) => x - y);
const want = lengths(layoutFromSpec(screen.triangle, { ...WORLD_CENTRE, pxPerCm: canvas.pxPerCm }));
const have = lengths(canvas.points);
return want.every((v, i) => Math.abs(v - have[i]) <= Math.max(2, v * 0.02));
};
const keepable = screen.keep && shown && (screen.requires ? classificationOf(screen.requires) === screen.requires : sameShape());
if (keepable && screen.kind === 'drag' && screen.goal) {
const shapeK = cameraFor(room, canvas.points, screen).k;
const goalK = cameraFor(room, framed(screen, canvas.points), screen).k;
if (goalK < shapeK * 0.8) {
prepared = 'morphed';
const pts = layoutFromSpec(screen.triangle, { ...WORLD_CENTRE, pxPerCm: canvas.pxPerCm });
canvas.setVisible(startVisibility(screen), { merge: false });
await Promise.all([
canvas.morphTo(pts, { duration: 950, signal: signal() }),
canvas.moveCamera(cameraFor(room, framed(screen, pts), screen), { duration: 950, signal: signal() }),
]);
return;
}
}
if (keepable) {
prepared = 'kept';
canvas.setVisible(startVisibility(screen), { merge: false });
await canvas.moveCamera(cameraFor(room, framed(screen, canvas.points), screen), { duration: 950, signal: signal() });
return;
}
if (shown || canvas.figures.length) {
await canvas.fadeOut({ signal: signal() });
canvas.clearFigures();
}
canvas.setZoom(1);
const pts = layoutFromSpec(screen.triangle, { ...WORLD_CENTRE, pxPerCm: canvas.pxPerCm });
canvas.setPoints(pts);
canvas.setCamera(cameraFor(room, framed(screen, pts), screen));
if (screen.kind === 'draw') {
canvas.setVisible({ sides: false, vertices: false }, { merge: false, instant: true });
return;
}
if (screen.fresh) {
setState('DEMONSTRATING');
await canvas.drawIn({ signal: signal() });
}
canvas.setVisible(startVisibility(screen), { merge: false });
}
async function narrate(text, options = {}) {
setState('NARRATING');
const line = board.narrate(text, options);
await withSignal(line.finished, signal());
}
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
const belowLabels = (gap = 34) => Math.round(66 * (canvas.camera?.k ?? 1) + gap);
function underTriangle(offset = belowLabels()) {
const box = viewBox();
return { left: Math.round(box.cx), top: Math.round(Math.min(box.bottom + offset, VIEW.height - 52)), center: true };
}
function nameTag(text, tone) {
audio.play('stamp');
const badge = createBadge({ overlayEl: board.overlayEl, text, tone, at: underTriangle() });
setTimeout(() => { if (badge.element.isConnected) { burstOn(board.overlayEl, badge.element, { count: 14, spread: 120, colors: ['#ffc83d', '#ffffff', '#2d69ad'] }); audio.play('sparkle'); } }, reduced() ? 0 : 420);
return badge;
}
const streak = createStreak();
function cheerAt(point, { big = false, sound = 'correct' } = {}) {
audio.play(sound, { pitch: streak.hit() });
audio.play('pop');
burst(board.overlayEl, point, big ? { count: 34, spread: 200 } : { count: 22, spread: 150 });
}
function cheerOn(el, options) {
if (!el?.isConnected) return;
squash(el);
cheerAt(overlayPoint(el), options);
}
const missed = () => streak.miss();
function checkpointCheer() {
audio.play('fanfare');
rain(board.overlayEl);
setTimeout(() => audio.play('sparkle'), reduced() ? 0 : 600);
}
const optionEl = (options, text) => [...options.element.querySelectorAll('.ws-option')].find((b) => b.textContent.trim() === text);
async function pulseLabelsInOrder(indices, gapMs = canvas.traceMs.side + 80) {
gapMs = Math.max(gapMs, canvas.traceMs.side + 80);
for (const i of indices) {
canvas.pulseSide(i);
canvas.pulseSideLabel(i);
audio.play('bloop');
await pause(gapMs);
}
}
async function pulseAnglesInOrder(indices, gapMs = canvas.traceMs.corner + 80) {
gapMs = Math.max(gapMs, canvas.traceMs.corner + 80);
for (const i of indices) {
canvas.pulseAngle(i);
audio.play('bloop');
await pause(gapMs);
}
}
const equalSideIndices = () => canvas.measured.equalSides.map((equal, i) => (equal ? i : -1)).filter((i) => i >= 0);
async function reinforce(kind) {
const m = canvas.measured;
if (kind === 'sides') await pulseLabelsInOrder(SIDE_ORDER);
else if (kind === 'angles') await pulseAnglesInOrder(CORNER_ORDER);
else if (kind === 'equalSides') { canvas.emphasiseSides(equalSideIndices(), { together: true }); audio.play('bloop'); await pause(canvas.traceMs.side + 80); }
else if (kind === 'rightAngle' && m.rightAt >= 0) { canvas.emphasiseAngles([m.rightAt]); await pulseAnglesInOrder([m.rightAt]); }
else if (kind === 'obtuseAngle' && m.obtuseAt >= 0) { canvas.emphasiseAngles([m.obtuseAt]); await pulseAnglesInOrder([m.obtuseAt]); }
await pause(200);
canvas.clearEmphasis();
}
const FOOT = ANSWER_TOP;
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
const ROW_AREA = Object.freeze({ left: 36, right: VIEW.width - 36, top: 6, bottom: 628 });
function rowItems(specs, { labels = null, ticks = false, arcs = false, below = 0 } = {}) {
const look = { labels, arcs, square: true, labelSize: 26, radius: 40 };
const strokeAt = (s) => (10 * s) / canvas.basePxPerCm;
const row = fitRow(specs, {
width: ROW_AREA.right - ROW_AREA.left, height: ROW_AREA.bottom - ROW_AREA.top - below, gap: 56,
maxScale: canvas.basePxPerCm * 1.2, stroke: strokeAt, ...look,
});
const y = ROW_AREA.top + (ROW_AREA.bottom - ROW_AREA.top - row.height - below) / 2;
const items = row.figures.map((f) => ({
vertices: f.vertices.map(([vx, vy]) => [vx + ROW_AREA.left, vy + y]),
cx: f.cx + ROW_AREA.left,
pxPerCm: row.scale, ticks, stroke: strokeAt(row.scale), ...look,
}));
items.bottom = y + row.height;
return items;
}
async function zoomIntoFigure(k, spec, room, { duration = 1500, next = null } = {}) {
const figure = canvas.figures[k];
const livePts = layoutFromSpec(spec, { ...WORLD_CENTRE, pxPerCm: canvas.basePxPerCm });
const target = next ? cameraFor(room, framed(next, livePts), next) : cameraFor(room, livePts);
const r = canvas.basePxPerCm / figure.item.pxPerCm;
const c = [livePts[0][0] - r * figure.vertices[0][0], livePts[0][1] - r * figure.vertices[0][1]];
const end = { k: target.k * r, tx: target.k * c[0] + target.tx, ty: target.k * c[1] + target.ty };
canvas.focusFigure(k);
await pause(300);
audio.play('whoosh');
await canvas.moveCamera(end, { duration, signal: signal() });
canvas.setZoom(1);
canvas.setPoints(livePts);
canvas.setCamera(target);
canvas.setVisible({ sides: true, vertices: true }, { merge: false, instant: true });
canvas.clearFigures();
}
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
if (info.goalMet) return { assisted: false, attempts: failures + 1, index: info.index };
failures += 1;
record(screen, { attempts: failures });
setState('FEEDBACK');
setFeedback('incorrect');
audio.play('softNo');
missed();
if (failures >= DRAG_FAIL_LIMIT) {
clearTimeout(hintTimer);
canvas.clearHint();
stopGhost();
setFeedback('assisted');
await say(LEARNING_COPY.feedback.assist, 'assist');
const hand = createGhostHand({ hostEl: board.overlayEl });
live.helpHand = hand;
const moved = await canvas.demonstrate(goal, hintVertex, { signal: signal(), onPoint: (p, phase) => hand.follow(p, phase === 'end' ? 'move' : phase) });
if (moved < 0 || !goalMet(goal, canvas.measured)) {
await canvas.morphTo(layoutFromSpec(GOAL_FALLBACK[goal], { ...WORLD_CENTRE, pxPerCm: canvas.pxPerCm }), { duration: 900, signal: signal() });
}
return { assisted: true, attempts: failures, index: moved < 0 ? hintVertex : moved, hand };
}
await say(goal === 'right' || goal === 'obtuse' ? LEARNING_COPY.feedback.angles : LEARNING_COPY.feedback.lengths, 'retry');
setFeedback('retry');
if (screen.instruction ?? screen.narration) board.showText(lines(screen.instruction ?? screen.narration).at(-1));
showHint();
}
} finally {
clearTimeout(hintTimer);
canvas.setDrag({ enabled: false, goal: null });
canvas.clearHint();
stopGhost();
}
}
async function showGoal(goal, gapMs = 320) {
const m = canvas.measured;
if (goal === 'isosceles' || goal === 'equilateral') {
canvas.emphasiseSides(equalSideIndices(), { together: true });
audio.play('bloop');
await pause(Math.max(gapMs, canvas.traceMs.side + 80));
} else if (goal === 'right' && m.rightAt >= 0) {
canvas.emphasiseAngles([m.rightAt]);
await pulseAnglesInOrder([m.rightAt], gapMs);
} else if (goal === 'obtuse' && m.obtuseAt >= 0) {
canvas.emphasiseAngles([m.obtuseAt]);
await pulseAnglesInOrder([m.obtuseAt], gapMs);
}
}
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
missed();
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
const runners = {
async draw(screen) {
setState('DEMONSTRATING');
await canvas.drawIn({ signal: signal() });
await narrate(screen.narration, { focus: screen.focus, cues: [{ phrase: 'triangle', run: () => canvas.sparkleVertices() }] });
await settle(screen.narration);
},
async count(screen) {
setState('DEMONSTRATING');
let counting = Promise.resolve();
const SIDE_MS = canvas.traceMs.side;
const countSides = async () => {
for (const i of SIDE_ORDER) {
canvas.emphasiseSides([i]);
await pause(SIDE_MS);
audio.play('bloop');
await canvas.showCountChip(i, String(SIDE_ORDER.indexOf(i) + 1));
await pause(250);
}
};
const spoken = board.narrate(screen.narration, { focus: screen.focus, cues: [
{ phrase: '3', run: () => { counting = countSides(); } },
] });
setState('NARRATING');
await withSignal(spoken.finished, signal());
await withSignal(counting, signal());
await pause(300);
canvas.clearEmphasis();
await settle(screen.narration);
canvas.clearChips();
},
async types(screen) {
setState('DEMONSTRATING');
const items = rowItems(screen.figures);
let resolveExplore;
const exploreSaid = new Promise((resolve) => { resolveExplore = resolve; });
const drawing = canvas.showFigures(items, { draw: true, signal: signal(), gapMs: 160 });
const spoken = board.narrate(screen.narration, { cues: [{ phrase: 'explore', run: () => resolveExplore() }] });
setState('NARRATING');
await withSignal(drawing, signal());
await withSignal(Promise.race([exploreSaid, spoken.finished]), signal());
setState('DEMONSTRATING');
await zoomIntoFigure(0, screen.next.triangle, nextRoom(screen), { next: nextScreen(screen) });
await withSignal(spoken.finished, signal());
await settle('');
},
async measureSides(screen) {
setState('DEMONSTRATING');
await narrate(screen.narration, { focus: screen.focus });
for (const i of SIDE_ORDER) {
await canvas.measureSide(i, { signal: signal() });
await pause(450);
}
await settle(screen.narration);
},
async bridgeAngles(screen) {
setState('DEMONSTRATING');
const [first, second] = lines(screen.narration);
const items = rowItems(screen.figures.map((f) => f.spec), { labels: 'sides', ticks: true });
const drawing = canvas.showFigures(items, { draw: true, signal: signal(), gapMs: 160 });
await narrate(first, { focus: 'sides' });
await withSignal(drawing, signal());
await narrate(second, { focus: 'angles' });
await zoomIntoFigure(0, screen.next.triangle, nextRoom(screen), { next: nextScreen(screen) });
await canvas.popQuestionMarks({ signal: signal() });
await settle('');
},
async measureAngles(screen) {
setState('DEMONSTRATING');
await narrate(screen.narration, { focus: screen.focus });
for (const i of CORNER_ORDER) {
await canvas.measureAngle(i, { signal: signal() });
await pause(450);
}
canvas.setVisible({ questionMarks: false });
await settle(screen.narration);
},
async compare90(screen) {
setState('DEMONSTRATING');
const eachAngle = async () => {
for (const i of CORNER_ORDER) {
canvas.emphasiseAngles([i]);
canvas.pulseAngle(i);
audio.play('bloop');
await canvas.compare90(i, { signal: signal(), holdMs: 1000 });
}
canvas.clearEmphasis();
};
let comparing = Promise.resolve();
const spoken = board.narrate(screen.narration, { focus: screen.focus, cues: [
{ phrase: 'All three angles', run: () => { comparing = eachAngle(); } },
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
const options = createOptions({
overlayEl: board.overlayEl, prompt: question.prompt, options: question.options, audio,
at: { top: ANSWER_TOP }, layout: 'row',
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
options.markCorrect(question.correct);
if (outcome.assisted) audio.play('snapEqual');
else cheerOn(optionEl(options, question.correct));
await pause(700);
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
await pause(canvas.traceMs.side + 80);
}
}
if (screen.highlightEqual) {
canvas.emphasiseSides(equalSideIndices(), { together: true });
audio.play('bloop');
await pause(canvas.traceMs.side + 80);
}
if (screen.highlightAngles) {
const which = screen.highlightAngles === 'right' ? [m.rightAt] : screen.highlightAngles === 'obtuse' ? [m.obtuseAt] : screen.highlightAngles;
canvas.emphasiseAngles(which.filter((i) => i >= 0));
await pulseAnglesInOrder(which.filter((i) => i >= 0));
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
const success = screen.success ?? {};
const checkpoint = screen.id.startsWith('CFU');
let line;
if (outcome.assisted) {
audio.play('snapEqual');
const explain = lines(screen.assisted?.explain ?? []);
if (explain.length) {
let lit = Promise.resolve();
await narrate(explain[0], { tone: 'assist', cues: [
{ phrase: 'this vertex', run: () => { canvas.sparkleVertex(outcome.index); audio.play('bloop'); } },
{ phrase: EXPLAIN_CUE[screen.goal], run: () => { lit = showGoal(screen.goal, 520).catch(() => {}); } },
] });
outcome.hand?.remove();
await lit;
for (const more of explain.slice(1)) await narrate(more, { tone: 'assist' });
} else {
outcome.hand?.remove();
await showGoal(screen.goal);
}
await makeRoomUnder();
if (success.badge) live.badge = nameTag(success.badge, success.tone);
line = screen.assisted?.narration ?? LEARNING_COPY.feedback.correct;
await narrate(line, { tone: 'correct' });
} else {
canvas.sparkleVertices();
cheerAt(canvas.vertexView(outcome.index ?? 0), { big: checkpoint });
if (checkpoint) checkpointCheer();
await Promise.all([showGoal(screen.goal), makeRoomUnder()]);
if (success.praise) { audio.play('chime'); live.praise = createPraise({ overlayEl: board.overlayEl, text: success.praise, at: underTriangle() }); }
line = success.narration;
await narrate(line, { tone: 'correct', cues: success.badge ? [{ phrase: success.name ?? success.badge.toLowerCase(), run: () => { live.badge ??= nameTag(success.badge, success.tone); } }] : null });
if (success.badge) live.badge ??= nameTag(success.badge, success.tone);
}
await settle(line);
canvas.clearEmphasis();
},
async recall(screen) {
setState('DEMONSTRATING');
const bySides = screen.by === 'sides';
const items = rowItems(screen.figures.map((f) => f.spec), bySides ? { labels: 'sides', ticks: true, below: 70 } : { labels: 'angles', arcs: true, below: 70 });
await canvas.showFigures(items, { draw: true, signal: signal(), gapMs: 120 });
const tags = [];
const nameFigure = (k) => {
if (tags[k]) return;
const f = screen.figures[k];
audio.play('stamp');
tags[k] = createBadge({ overlayEl: board.overlayEl, text: f.name, tone: f.tone, at: { left: Math.round(items[k].cx), top: Math.round(items.bottom + 18), center: true } });
};
await narrate(screen.narration, { cues: screen.figures.map((f, k) => ({ phrase: f.cue, run: () => nameFigure(k) })) });
screen.figures.forEach((_, k) => nameFigure(k));
await settle(screen.narration);
},
async sort(screen) {
setState('DEMONSTRATING');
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
if (ok) {
setTimeout(() => {
const tray = board.overlayEl.querySelector(`.ws-tray[data-bin="${binId}"]`);
if (!tray) return;
audio.play('chime', { pitch: streak.hit() });
audio.play('pop');
burstOn(board.overlayEl, tray, { count: 16, spread: 130 });
}, reduced() ? 0 : 380);
} else {
missed();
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
sorter.setEnabled(false);
screen.cards.forEach((_, i) => setTimeout(() => audio.play('pop', { pitch: 2 ** ((2 * i) / 12) }), reduced() ? 0 : 380 + i * 120));
await withSignal(sorter.entered, signal());
await narrate(screen.narration);
setState('INTERACTING');
setFeedback('interacting');
sorter.setEnabled(true);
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
await pause(450);
if (assisted) audio.play('correct');
else checkpointCheer();
await narrate(screen.success, { tone: 'correct' });
await settle(screen.success);
},
async multi(screen) {
setState('DEMONSTRATING');
let resolveChecked;
let checked = new Promise((resolve) => { resolveChecked = resolve; });
const grid = createMultiGrid({ overlayEl: board.overlayEl, cards: screen.cards, audio, onChange: (selection) => check.setEnabled(selection.size > 0) });
grid.setEnabled(false);
const check = createPillButton({ overlayEl: board.overlayEl, text: LEARNING_COPY.check, tone: 'check', at: { center: true, top: FOOT }, enabled: false, onPress: () => { audio.play('uiTap'); resolveChecked(); } });
live.grid = grid;
live.check = check;
await withSignal(grid.entered, signal());
await narrate(screen.narration);
setState('INTERACTING');
setFeedback('interacting');
grid.setEnabled(true);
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
missed();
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
grid.markResult(screen.correct);
if (assisted) audio.play('correct');
else {
const picks = screen.correct.map((id) => board.overlayEl.querySelector(`.ws-pick[data-card="${id}"]`)).filter(Boolean);
picks.forEach((el, n) => setTimeout(() => { audio.play('pop'); burstOn(board.overlayEl, el, { count: 16, spread: 140 }); }, reduced() ? 0 : n * 160));
audio.play('correct', { pitch: streak.hit() });
setTimeout(checkpointCheer, reduced() ? 0 : 300 + picks.length * 160);
}
await check.remove();
live.check = null;
await narrate(screen.success, { tone: 'correct' });
await settle(screen.success);
},
async classify(screen) {
await ensureDock(screen);
if (screen.narration) await narrate(screen.narration);
const questions = screen.questions ?? [screen.question];
const tags = screen.tags ?? [];
let attempts = 0;
let assisted = false;
for (const [q, question] of questions.entries()) {
const angleStep = (screen.step === 'angles') || Boolean(question.reveal);
if (q > 0 && screen.layout === 'classic') {
await canvas.moveCamera(cameraFor(ROOM.classicDock), { duration: 950, signal: signal() });
await dock.moveTo({ left: Math.round(viewBox().cx), top: PLATE_TOP }, { row: true, ms: 620 });
}
if (angleStep) await revealAngles();
let at = { left: COLUMN.left, top: COLUMN.top + dock.tags.length * 84 + (dock.tags.length ? 30 : 0) };
let layout = 'column';
if (screen.layout === 'classic') {
at = { top: ANSWER_TOP };
layout = 'row';
}
const options = createOptions({
overlayEl: board.overlayEl, prompt: question.prompt, options: question.options, audio,
at, layout,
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
options.markCorrect(question.correct);
if (outcome.assisted) audio.play('snapEqual');
else cheerOn(optionEl(options, question.correct));
await pause(700);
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
if (screen.success.cues?.sides) cues.push({ phrase: screen.success.cues.sides, run: () => { canvas.emphasiseSides(m.equalSides.some(Boolean) ? equalSideIndices() : [0, 1, 2], { together: true }); dock.pulse(0); } });
if (screen.success.cues?.angles) cues.push({ phrase: screen.success.cues.angles, run: () => { canvas.clearEmphasis(); if (m.obtuseAt >= 0) canvas.emphasiseAngles([m.obtuseAt]); else if (m.rightAt >= 0) canvas.emphasiseAngles([m.rightAt]); dock.pulse(1); } });
if (screen.id.startsWith('CFU') && !assisted) checkpointCheer();
await narrate(screen.success.narration, { tone: 'correct', cues });
await pause(300);
canvas.clearEmphasis();
await settle(screen.success.narration);
} else {
await settle('');
}
},
async dualTags(screen) {
await ensureDock(screen);
const box = viewBox();
await dock.moveTo({ left: Math.round(box.cx), top: Math.round(Math.min(VIEW.height - 58, box.bottom + belowLabels())) }, { row: true });
const m = canvas.measured;
await narrate(screen.narration, { focus: screen.focus, cues: [
{ phrase: screen.cues.sides, run: () => { canvas.clearEmphasis(); canvas.emphasiseSides(equalSideIndices(), { together: true }); dock.pulse(0); audio.play('bloop'); } },
{ phrase: screen.cues.angles, run: () => { canvas.clearEmphasis(); if (m.rightAt >= 0) { canvas.emphasiseAngles([m.rightAt]); canvas.pulseAngle(m.rightAt); } dock.pulse(1); audio.play('bloop'); } },
] });
await pause(400);
canvas.clearEmphasis();
await settle(screen.narration);
},
async label(screen) {
setState('DEMONSTRATING');
let failures = 0;
let busy = false;
let resolveDone;
const done = new Promise((resolve) => { resolveDone = resolve; });
const boardEl = createLabelBoard({
overlayEl: board.overlayEl, shapes: screen.shapes, tags: screen.tags, audio,
onPlace: (tagId, shapeId, ok) => {
if (ok) {
setTimeout(() => {
const tag = board.overlayEl.querySelector(`.ws-label-card[data-shape="${shapeId}"] .ws-tag[data-tag="${tagId}"]`);
audio.play('chime', { pitch: streak.hit() });
audio.play('pop');
if (tag) burstOn(board.overlayEl, tag, { count: 14, spread: 120 });
}, reduced() ? 0 : 420);
} else { missed(); failures += 1; record(screen, { attempts: failures }); onMiss(); }
},
onComplete: () => resolveDone(),
});
live.labels = boardEl;
boardEl.setEnabled(false);
await withSignal(boardEl.entered, signal());
await narrate(screen.narration);
setState('INTERACTING');
setFeedback('interacting');
boardEl.setEnabled(true);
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
if (assisted) audio.play('correct');
else {
checkpointCheer();
if (screen.success.praise) live.praise = createPraise({ overlayEl: board.overlayEl, text: screen.success.praise, at: { left: VIEW.width / 2, top: ANSWER_TOP + 20, center: true } });
}
await narrate(screen.success.narration, { tone: 'correct' });
await settle(screen.success.narration);
},
async recap(screen) {
setState('DEMONSTRATING');
const view = recapView(screen.items);
plan = view;
await narrate(screen.narration);
for (const [i, item] of screen.items.entries()) {
let building = Promise.resolve();
const note = view.bridge.explain(item.tone);
await narrate(`${item.name}. ${item.text}`, { cues: [
{ phrase: item.name, run: () => { building = view.bridge.drawKind(item.tone, { audio }); } },
{ phrase: item.text.split(' ')[0], run: () => {
building = building.then(() => {
view.bridge.focus(item.tone);
return note.reveal({ audio });
});
} },
] });
await withSignal(building, signal());
await pause(450);
note.fade();
audio.play('whoosh');
await withSignal(view.recap.collect(i, view.bridge.pointOf(item.tone)), signal());
audio.play('pop');
audio.play('chime', { pitch: 2 ** ((2 * i) / 12) });
burstOn(board.overlayEl, view.recap.cards[i], { count: 12, spread: 110 });
await pause(200);
}
view.bridge.focus(null);
await narrate(screen.closing, { cues: [
{ phrase: 'classified', run: () => { view.bridge.drawRest({ audio }); } },
{ phrase: 'both', run: () => { view.recap.hop(); audio.play('sparkle'); } },
] });
await settle(screen.closing);
},
async handoff(screen) {
setState('DEMONSTRATING');
const [first, second] = lines(screen.narration);
let view = plan;
plan = null;
let drawing;
if (view?.bridge.element.isConnected) {
view.bridge.focus(null);
view.recap.unlight();
drawing = view.bridge.drawRest({ audio, ms: 110 });
view.bridge.setScale(BRIDGE_PLAN.roomy.scale);
view.recap.moveTo(BRIDGE_PLAN.roomy.cardsTop);
} else {
view = recapView(LEARNING_SCREENS.find((s) => s.kind === 'recap').items);
view.recap.collectAll();
view.bridge.setScale(BRIDGE_PLAN.roomy.scale, { ms: 0 });
view.recap.moveTo(BRIDGE_PLAN.roomy.cardsTop, { ms: 0 });
drawing = view.bridge.draw({ audio, perMemberMs: 110 });
}
await narrate(first, { focus: 'triangle frames' });
await withSignal(drawing, signal());
for (const [i, item] of view.items.entries()) {
view.bridge.focus(item.tone);
view.recap.light(i);
audio.play('pop');
audio.play('chime', { pitch: 2 ** ((2 * i) / 12) });
burst(board.overlayEl, view.bridge.pointOf(item.tone), { count: 10, spread: 80 });
await pause(560);
}
view.bridge.focus(null);
view.recap.unlight();
await pause(250);
await narrate(second, { cues: [{ phrase: 'build', run: () => { audio.play('celebration'); rain(board.overlayEl, { fadeBy: 520 }); } }] });
record(screen, { correct: true });
view.recap.setTappable(true);
await continueButton({ text: screen.cta, tone: 'go', top: FOOT });
view.recap.setTappable(false);
replays += 1;
},
};
function recapView(items) {
const bridge = createBridgeDrawing({ overlayEl: board.overlayEl });
const view = { bridge, items, recap: null };
view.recap = createRecapBoard({ overlayEl: board.overlayEl, items, onTap: (i) => replayKind(view, i) });
live.bridge = bridge;
live.recap = view.recap;
return view;
}
async function replayKind(view, i) {
const mine = ++replays;
const item = view.items[i];
const back = board.narrationText;
audio.play('uiTap');
view.recap.light(i);
view.bridge.focus(item.tone);
const note = view.bridge.explain(item.tone);
const line = board.narrate(`${item.name}. ${item.text}`, { cues: [{ phrase: item.text.split(' ')[0], run: () => { note.reveal({ audio }); } }] });
await line.finished.catch(() => {});
await wait(reduced() ? 0 : 1400);
if (mine !== replays) return;
note.fade();
view.recap.unlight();
view.bridge.focus(null);
board.showText(back);
}
function classicDockTop(screen) {
return roomOf(screen) === ROOM.classicDock ? PLATE_TOP : ANSWER_TOP;
}
async function ensureDock(screen) {
if (!dock) {
const classic = screen.layout === 'classic';
dock = createTagDock({ overlayEl: board.overlayEl, at: classic ? { left: Math.round(viewBox().cx), top: classicDockTop(screen) } : { left: COLUMN.left, top: COLUMN.top } });
if (classic) dock.element.classList.add('ws-dock--row');
} else if (screen.layout === 'classic') {
await dock.moveTo({ left: Math.round(viewBox().cx), top: classicDockTop(screen) }, { row: true, ms: dock.tags.length ? 620 : 0 });
}
live.dock = dock;
const need = screen.kind === 'dualTags' ? screen.tags : screen.step === 'angles' ? [LEARNING_SCREENS.find((s) => s.id === 'L19').question.correct] : [];
need.forEach((tag, i) => {
const text = typeof tag === 'string' ? tag : tag.text;
if (!dock.tags[i]) dock.add(text, typeof tag === 'string' ? TAG_TONE[text] : tag.tone);
});
}
async function revealAngles() {
if (inSet(canvas.visible.angleLabels)) return;
setState('DEMONSTRATING');
for (const i of CORNER_ORDER) {
const v = canvas.visible;
canvas.setVisible({ angleArcs: [...asList(v.angleArcs), i], angleLabels: [...asList(v.angleLabels), i], square: true });
canvas.pulseAngle(i);
audio.play('bloop');
await pause(650);
}
}
const asList = (value) => (value === true ? [0, 1, 2] : Array.isArray(value) ? value : []);
const inSet = (value) => value === true || (Array.isArray(value) && value.length === 3);
async function runScreen(screen) {
current = screen;
gameState.update({ learningScreen: screen.id });
board.cancelCues();
const keepDock = Boolean(dock) && (screen.kind === 'dualTags' || (screen.kind === 'classify' && screen.step === 'angles'));
const keepPlan = screen.kind === 'handoff' && Boolean(plan?.bridge.element.isConnected);
if (!keepPlan) plan = null;
replays += 1;
await clearOverlay({ keepDock, keep: keepPlan ? [plan.bridge.element, plan.recap.element] : [] });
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
prepared,
results: JSON.parse(JSON.stringify(results)),
}),
dragTarget(vertexIndex) {
const goal = current?.goal;
if (!goal) return null;
const i = vertexIndex ?? current.hintVertex ?? 0;
return { index: i, from: client(canvas.points[i]), to: client(canvas.solutionFor(goal, i)) };
},
missTarget(vertexIndex) {
const goal = current?.goal;
if (!goal) return null;
const i = vertexIndex ?? 0;
const from = canvas.points[i];
for (const [dx, dy] of [[-60, 0], [60, 0], [0, -50], [0, 50], [-40, -40], [40, 40], [-110, 30], [110, 30], [0, 90]]) {
const to = [from[0] + dx, from[1] + dy];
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
return { createLearningFlow };
});
__define('js/learning/debug-panel.js', function () {
function createDebugPanel({ hostEl, flow }) {
const panel = document.createElement('div');
panel.className = 'ws-debug';
panel.innerHTML = `
    <button type="button" class="ws-debug__btn" data-act="back" aria-label="Back">◀ Back</button>
    <select class="ws-debug__select" aria-label="Jump to a screen"></select>
    <button type="button" class="ws-debug__btn ws-debug__btn--next" data-act="next" aria-label="Next">Next ▶</button>
    <span class="ws-debug__state"></span>`;
const select = panel.querySelector('.ws-debug__select');
const stateEl = panel.querySelector('.ws-debug__state');
for (const screen of flow.screens) {
const option = document.createElement('option');
option.value = screen.id;
option.textContent = `${screen.id} · ${screen.kind}`;
select.appendChild(option);
}
select.addEventListener('change', () => flow.jumpTo(select.value));
panel.querySelector('[data-act="back"]').addEventListener('click', () => flow.back());
panel.querySelector('[data-act="next"]').addEventListener('click', () => flow.next());
const render = () => {
const current = flow.current;
if (current && select.value !== current.id) select.value = current.id;
stateEl.textContent = `${flow.index + 1}/${flow.screens.length} · ${flow.state}`;
panel.classList.toggle('is-waiting', flow.state === 'WAITING_FOR_INPUT');
};
const off = flow.onChange(render);
const timer = setInterval(render, 300);
hostEl.appendChild(panel);
render();
return { element: panel, destroy() { clearInterval(timer); off(); panel.remove(); } };
}
return { createDebugPanel };
});
__define('js/screens/learning-screen.js', function () {
const { DEBUG_MODE } = __require('js/config.js');
const { createSequenceScope, wait, isAbortError } = __require('js/core/motion.js');
const { createWorkshopBoard, BOARD } = __require('js/learning/workshop-board.js');
const { createTriangleCanvas } = __require('js/learning/triangle-canvas.js');
const { createLearningFlow } = __require('js/learning/learning-flow.js');
const { createDebugPanel } = __require('js/learning/debug-panel.js');
const { playWorkshopIntro, playWorkshopOutro } = __require('js/learning/workshop-intro.js');
const { LEARNING_COPY } = __require('js/learning/learning-content.js');
function createLearningScreen({ els, audio, voice, camera, triangles, feedback, builder, fx, gameState, screenManager, learningNext = 'how-to-play' }) {
const scope = createSequenceScope();
const params = new URLSearchParams(location.search);
const startLesson = params.get('lesson');
const qa = params.get('qa') === '1' || DEBUG_MODE;
const debug = params.get('debug') === '1' || params.get('dev') === '1';
let board = null;
let canvas = null;
let flow = null;
let debugPanel = null;
let onKey = null;
let backdrop = null;
async function enterWorkshop({ settle = false, under = false } = {}) {
els.crane.classList.add('is-away');
els.platform.classList.add('is-away');
if (backdrop) return;
backdrop = new Image();
backdrop.className = 'learning-backdrop';
backdrop.src = BOARD.backdrop;
backdrop.alt = '';
backdrop.draggable = false;
els.workshop.prepend(backdrop);
await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
if (under) backdrop.classList.add('is-under');
if (settle) backdrop.classList.add('is-settling');
backdrop.classList.add('is-on');
await wait(settle ? 1200 : 900, scope.signal);
}
async function backToSite() {
board?.destroy();
board = null;
canvas = null;
backdrop?.remove();
backdrop = null;
els.crane.classList.remove('is-away');
els.platform.classList.remove('is-away');
builder.show();
triangles.showIntroPile();
await camera.focus({ x: 960, y: 580, scale: 1.7, duration: 0 }).catch(() => {});
}
async function run() {
try {
camera.reset(600).catch(() => {});
builder.show();
await triangles.clearIntroPile();
builder.hide();
audio.setMusicMode?.('workshop');
board = createWorkshopBoard({ hostEl: els.workshop, voice, audio });
board.root.classList.add('is-lowered');
canvas = createTriangleCanvas({ host: board.stageEl, width: BOARD.canvas.width, height: BOARD.canvas.height, audio });
if (startLesson) {
await enterWorkshop();
board.ready();
} else {
els.crane.classList.add('is-away');
els.platform.classList.add('is-away');
await playWorkshopIntro({
hostEl: els.workshop, audio, signal: scope.signal,
lines: LEARNING_COPY.huddle,
say: async (text, options) => {
const line = feedback.showBubble(text, options);
await line.finished;
await feedback.hideBubble();
},
hush: () => { voice.stop(); feedback.hideBubble({ instant: true }); },
onOverhead: async ({ settle }) => {
await enterWorkshop({ settle, under: true });
board.ready();
await wait(settle ? 450 : 200, scope.signal);
},
});
}
await board.rise({ signal: scope.signal });
flow = createLearningFlow({ board, canvas, audio, fx, gameState, qa, manual: debug });
if (debug) debugPanel = createDebugPanel({ hostEl: els.hud, flow });
onKey = (event) => {
if (event.key !== 'd' && event.key !== 'D') return;
if (event.target && /input|textarea|select/i.test(event.target.tagName)) return;
if (debugPanel) { debugPanel.destroy(); debugPanel = null; flow?.setManual(false); }
else if (flow) { debugPanel = createDebugPanel({ hostEl: els.hud, flow }); flow.setManual(true); }
};
window.addEventListener('keydown', onKey);
const completed = await flow.run(startLesson);
if (!completed) return;
await wait(200, scope.signal);
await board.lower({ signal: scope.signal });
await playWorkshopOutro({
hostEl: els.stage, beforeEl: els.hud, tableEl: backdrop, audio, signal: scope.signal,
line: LEARNING_COPY.beaver.wrapUp,
say: async (text, options) => {
const line = feedback.showBubble(text, options);
await line.finished;
await feedback.hideBubble();
},
hush: () => { voice.stop(); feedback.hideBubble({ instant: true }); },
onCovered: backToSite,
onSite: () => {
audio.setMusicMode?.('site');
camera.reset(1800, scope.signal).catch(() => {});
},
});
builder.cheer();
await wait(1400, scope.signal);
if (screenManager.currentName === 'learning') screenManager.go(learningNext);
} catch (error) {
if (!isAbortError(error)) console.error('[learning]', error);
}
}
return {
async enter() {
run();
},
async exit() {
scope.cancel();
flow?.stop();
flow = null;
debugPanel?.destroy();
debugPanel = null;
if (onKey) { window.removeEventListener('keydown', onKey); onKey = null; }
board?.destroy();
board = null;
canvas = null;
audio.setMusicMode?.('site');
backdrop?.remove();
backdrop = null;
els.crane.classList.remove('is-away');
els.platform.classList.remove('is-away');
builder.show();
await feedback.hideBubble();
if (!triangles.pileItems().length) triangles.showIntroPile();
voice.stop();
},
};
}
return { createLearningScreen };
});
__define('js/screens/learning-end-screen.js', function () {
const { createSequenceScope, wait, playClassAnimation } = __require('js/core/motion.js');
const REPLAY_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5a11 11 0 1 1-10.4 7.4" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/><path d="M3.2 5.6 5.6 13l7.2-2.6" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function createLearningEndScreen({ els, audio, camera, builder, fx, screenManager }) {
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
return { createLearningEndScreen };
});
__define('js/main.js', function () {
const { DEBUG_MODE } = __require('js/config.js');
const { STAGE, CRANE_RIG, CRANE_LAYOUT, PLATFORM_LAYOUT, DECK_LAYOUT, PIER_LAYOUT } = __require('js/data/layout.js');
const { createGameState } = __require('js/core/game-state.js');
const { createGameLoop } = __require('js/core/game-loop.js');
const { preloadImages } = __require('js/core/asset-loader.js');
const { createAudioManager } = __require('js/core/audio-manager.js');
const { createVoiceManager } = __require('js/core/voice-manager.js');
const { createCameraController } = __require('js/core/camera-controller.js');
const { createScreenManager } = __require('js/core/screen-manager.js');
const { buildCraneDom, createCraneController } = __require('js/gameplay/crane-controller.js');
const { createClawController } = __require('js/gameplay/claw-controller.js');
const { createFeedbackController } = __require('js/gameplay/feedback-controller.js');
const { createEffects } = __require('js/gameplay/effects.js');
const { createYardController } = __require('js/gameplay/yard-controller.js');
const { createBridgeScenery } = __require('js/gameplay/bridge-scenery.js');
const { FRAME_IMAGES } = __require('js/gameplay/frame-shapes.js');
const { startWater } = __require('js/gameplay/water.js');
const { createBuilderCharacter, BUILDER_FRAME_SOURCES } = __require('js/gameplay/builder-character.js');
const { createTitleScreen, TITLE_IMAGES } = __require('js/screens/title-screen.js');
const { INTRO_IMAGES } = __require('js/learning/workshop-intro.js');
const { createSiteCrew, CREW_IMAGES } = __require('js/gameplay/site-crew.js');
const { createHookScreen } = __require('js/screens/hook-screen.js');
const { createLearningScreen } = __require('js/screens/learning-screen.js');
const { createLearningEndScreen } = __require('js/screens/learning-end-screen.js');
const { BOARD } = __require('js/learning/workshop-board.js');
const { WIDGET_IMAGES } = __require('js/learning/workshop-widgets.js');
const { LEARNING_SCREENS } = __require('js/learning/learning-content.js');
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
panel.hidden = name === 'learning';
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
setTimeout(resolve, timeoutMs);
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
els.bridge.appendChild(els.crew);
const crew = createSiteCrew({ layerEl: els.crew, fx, audio });
gameState.subscribe((state) => builder.setGameState(state));
const feedback = createFeedbackController({ overlaysEl: els.overlays, voice, builder });
const screenManager = createScreenManager({ gameState, onError: (error) => console.error('[screen]', error) });
crane.teleport(CRANE_LAYOUT.homeX);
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
});
__require('js/main.js');
})();
