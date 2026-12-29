// CHARGE SHATTER economy. Counts reconcile: 6 waves x 10s = 60s,
// 24 buildings = 12 back + 12 front. Score is the x10 WIN scale:
// weak bounce 1,000, PERFECT shatter 2,500 (+ combo x200 bonus),
// collectible shard 400, boss hit 5,000, boss shatter 20,000.
// Shards also bank sparks for the priced roof options.
export const W = 1024, H = 640;
export const RUN_SECONDS = 60, WAVES = 6, WAVE_SECONDS = 10;
export const BUILDINGS_TOTAL = 24, BUILDINGS_PER_ROW = 12;
export const SCORE_BOUNCE = 1000, SCORE_PERFECT = 2500, SCORE_SHARD = 400;
export const SCORE_BOSS_HIT = 5000, SCORE_BOSS_SHATTER = 20000;
export const COMBO_BONUS_PER = 120; // capped at combo 25 in game60
export const SHARDS_PER_SHATTER = 6, SHARDS_PER_BOSS_HIT = 8, SHARDS_PER_BOSS_SHATTER = 12;
export const PRICE_PATCH = 120, PRICE_WIDER = 200, PRICE_SLOW = 80;
// Hold-to-charge zones (fraction of a full 1.0s hold): release in the
// gold PERFECT band to shatter; release past it and the landing
// cracks your own roof (-1 roof by your own greed).
export const CHARGE_SECONDS = 1.0, CHARGE_PERFECT_LO = 0.42, CHARGE_PERFECT_HI = 0.75;
export function chargeZone(charge) {
  if (charge > CHARGE_PERFECT_HI) return 'over';
  if (charge >= CHARGE_PERFECT_LO) return 'perfect';
  return 'weak';
}
// Concurrent comets per wave; wave 6 = MOTHER COMET boss (HP 3
// perfects to shatter) plus two regulars.
export const COMETS_BY_WAVE = [1, 1, 1, 2, 2, 3];
export const WAVE_NAMES = ['FIRST FALL', 'TAILWIND', 'CROSSFIRE', 'TWIN TAILS', 'ROOF RAIN', 'MOTHER COMET'];
export const BOSS_WAVE = 6, BOSS_RADIUS = 62, BOSS_HP = 3;
export function waveOf(elapsed) { return Math.min(WAVES, 1 + Math.floor(elapsed / WAVE_SECONDS)); }
export function speedFactor(wave) { return 1 + 0.15 * (wave - 1); }
// Deterministic RNG so screenshot staging and replays are stable.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
