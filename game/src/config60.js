// Counts reconcile: 6 waves x 10s = 60s. 24 buildings = 12 back + 12 front.
// Comet speed +15% per wave; splits to 2 comets in wave 4, 3 in wave 6.
// Score (polish36 x10 scale vs brew/kiarash 5-figure legibility): bounce 100,
// perfect centre headbutt 250, spark 50 (8 sparks/wave = 48). Bank economy unchanged.
// Sparks bank funds: PATCH ROOF 120 (+3 buildings), WIDER HEAD 200, SLOW COMET 80.
export const W = 1024, H = 640;
export const RUN_SECONDS = 60, WAVES = 6, WAVE_SECONDS = 10;
export const BUILDINGS_TOTAL = 24, BUILDINGS_PER_ROW = 12;
export const SCORE_BOUNCE = 100, SCORE_PERFECT = 250, SCORE_SPARK = 50;
export const SPARKS_PER_WAVE = 8;
export const PRICE_PATCH = 120, PRICE_WIDER = 200, PRICE_SLOW = 80;
export const COMETS_BY_WAVE = [1, 1, 1, 2, 2, 3];
// Every wave is named on screen; wave 6 is the boss: one giant MOTHER COMET
// (r44, vs r27 regulars) plus two regulars, announced by name.
export const WAVE_NAMES = ['FIRST FALL', 'TAILWIND', 'CROSSFIRE', 'TWIN TAILS', 'ROOF RAIN', 'MOTHER COMET'];
export const BOSS_WAVE = 6, BOSS_RADIUS = 44;
export function waveOf(elapsed) { return Math.min(WAVES, 1 + Math.floor(elapsed / WAVE_SECONDS)); }
export function speedFactor(wave) { return 1 + 0.15 * (wave - 1); }
// Deterministic RNG so screenshot staging and replays are stable.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
