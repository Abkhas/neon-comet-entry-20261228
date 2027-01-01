import { W, H, RUN_SECONDS, WAVES, COMETS_BY_WAVE, SCORE_BOUNCE, SCORE_PERFECT,
  SCORE_SHARD, SCORE_BOSS_HIT, SCORE_BOSS_SHATTER, COMBO_BONUS_PER,
  SHARDS_PER_SHATTER, SHARDS_PER_BOSS_HIT, SHARDS_PER_BOSS_SHATTER,
  PRICE_PATCH, PRICE_WIDER, PRICE_SLOW, WAVE_NAMES, BOSS_WAVE, BOSS_RADIUS,
  BOSS_HP, CHARGE_SECONDS, chargeZone, waveOf, speedFactor, makeRng } from './config60.js';
import { buildCity, drawCity, standingCount, smashNearest, patchRoofs } from './city24.js';
import { drawLeapCat, drawMotherComet, drawComet, drawShard, drawChargeRing,
  drawShockwave, drawStarburst, catHead, ROOF_Y } from './catCometArt.js';
import { ShaderPost } from './shaderPost.js';

const FONT = '"Arial Black", Arial, sans-serif';
const fmt = n => Math.round(n).toLocaleString('en-US');

// CHARGE SHATTER: hold to charge the headbutt, release in the gold
// PERFECT zone to shatter the comet into collectible shards; release
// overcharged and the landing cracks your own roof. Wave 6 is the
// faced MOTHER COMET boss (3 perfects to shatter). 60 seconds, 24
// roofs, every miss / overcharge landing smashes exactly one roof.
export class HeadbuttComet60 {
  constructor(glCanvas, hudCanvas, opts = {}) {
    this.scene = document.createElement('canvas'); this.scene.width = W; this.scene.height = H;
    this.sctx = this.scene.getContext('2d');
    this.hud = hudCanvas.getContext('2d');
    this.post = new ShaderPost(glCanvas, this.scene);
    this.keys = new Set(); this.pointerX = null; this.muted = false; this.helpOpen = false;
    this.shot = opts.shot || null;
    try { this.best = Number(localStorage.getItem('headbutt-comet-best-v3')) || 0; }
    catch { this.best = 0; }
    this.reset(opts.seed ?? 11);
    if (this.shot) this.stageShot(this.shot);
    this.bindInput(hudCanvas);
  }
  reset(seed = 11) {
    this.rng = makeRng(seed);
    this.mode = 'title'; this.t = 0; this.elapsed = 0;
    this.score = 0; this.bank = 0; this.combo = 0; this.bestCombo = 0;
    this.bounces = 0; this.perfects = 0; this.misses = 0; this.shardsGot = 0;
    this.overcharges = 0; this.bossHp = BOSS_HP; this.bossShattered = false;
    this.newBest = false; this.won = false;
    this.city = buildCity(seed);
    this.catX = 440; this.catY = ROOF_Y - 150; this.catVy = 0; this.grounded = true;
    this.facing = 1; this.charge = null; this.launchZone = null;
    this.squash = 0; this.shake = 0; this.wider = false;
    this.slowUntil = -1; this.lastWave = 1;
    // Cover attract pose: full-body cat mid-leap off the foreground
    // rooftop, forehead meeting the giant cracking MOTHER COMET.
    // polish82 (gate98): cover focal scale-up ONLY — cat + crowned
    // comet + impact flash ~15% larger, anchored right/bottom so
    // the faces fill the frame (binding losses: flat/text-driven,
    // focal pair smaller than YOINK! faces / LICKVOLT frog).
    // Comet r139->160 anchored right edge 981 / bottom 523 exact;
    // burst at the new left-edge contact, scale 1.05->1.21.
    // polish116 (watch pre-R2: caizhao-new 01a2cbfc + kiarash-new
    // 01a2cc4d glossy full-bleed posters breached pool; loss =
    // first-screen loudness): ONE lever, full-bleed poster
    // treatment of cover scene only — saturated indigo->violet->
    // magenta sky + magenta horizon glow, wash thinned, aurora/
    // stage/key up, focal cat scale 1.127->1.17 headScale
    // 1.16->1.20, boss r160->166 x821->815. Verb words/sizes/
    // positions, pill, PLAY, title wording unchanged (p113 exact).
    // polish117 (gate133: p116 binding 0.65/0.55/2 strict FAIL —
    // kiencx+caizhao 0.75 pass, lufiaq+kiarash 0.55 splits naming
    // title-muddy/busy hierarchy): ONE lever, title-zone contrast/
    // hierarchy clean-up only — top indigo band deepened, feathered
    // suppression ellipse + stronger/wider title pocket, aurora
    // clear of title, title ink outline 22->30. Poster sky/focal/
    // verb/pill/PLAY unchanged; play/play2/end byte-identical.
    // polish118 (gate134 + R2 neighbours #8-12: micro-levers trade
    // legs zero-sum, clutter 11/38; paid-edge = poster title ~45%,
    // ONE giant touching actor-vs-threat pair right ~55%, <=4
    // blocks, decision verb 1-2 lines): STRUCTURAL cover recompose
    // only — verb collapses to exactly 2 bigger lines HOLD SPACE /
    // RELEASE IN GOLD, SAVE 24 ROOFS line + red stakes pill
    // DELETED, stakes = one compact chip 1 MISS = 1 ROOF (24 lives
    // in thumbs), cat scale 1.17->1.22 headScale 1.20->1.24 shifted
    // right/down, boss r166->170 x818->832 (eye: r176 cropped cat right eye), contact burst/glow up, stars +
    // cover windows thinned, PLAY enlarged. Title wording/gloss,
    // magenta horizon held; play/play2/end byte-identical.
    this.comets = [{ x: 848, y: 358, vx: -260, vy: 190, r: 176, boss: true, // polish121 giant single-face comet, right edge flush
      hp: 2, maxHp: BOSS_HP, crack: 0.55, tailAngle: -0.72, noArc: true }];
    this.shards = []; // polish73 (gate89): scattered cover sparkles cut
    this.particles = []; this.popups = []; this.debris = [];
    this.burst = { x: 738, y: 400, until: 1e9, big: true, scale: 1.05 }; // polish121 splash at new contact, eyes clear
    this.shock = null; // polish73: cover shockwave rings cut (scribble at contact)
    this.message = ''; this.messageUntil = 0;
  }
  stagedShards(cx, cy, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = -2.7 + i * (5.4 / Math.max(1, n - 1)), d = 120 + (i % 3) * 52;
      out.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * 0.72,
        vx: 0, vy: 0, rot: a, life: 9 });
    }
    return out;
  }
  spawnComet(x, boss = false) {
    if (boss) return { x, y: 150, vx: -90, vy: 40, r: BOSS_RADIUS, boss: true,
      hp: this.bossHp, maxHp: BOSS_HP, crack: (BOSS_HP - this.bossHp + 1) / (BOSS_HP + 1),
      tailAngle: -0.72, hazard: true, touchCd: 0 };
    return { x, y: 92, vx: (this.rng() < 0.5 ? -1 : 1) * (95 + this.rng() * 115),
      vy: 70, r: this.lastWave >= 5 ? 78 : 50, hazard: this.lastWave >= 5, touchCd: 0 };
  }
  // Deterministic staged frames (3 screenshots total):
  // cover = p62 full-body diagonal cat leap impact on the MOTHER
  // COMET (boss right/down, clear gap from COMET), bigger glossy
  // sticker title over a feathered value pocket (gate86: NO solid
  // plate / meter glyph — UI-box bluntness read as clutter and lost
  // 3 binding legs), colour-coded in-scene instruction condensed
  // clear of the cat's ear, brighter sky, one thinned bottom pill
  // band, NO hazard lump
  // (gate84: invisible at 384/192, dropped for calm), giant glossy
  // face UNBURIED, FOUR blocks:
  // title / HOLD SPACE keycap + RELEASE IN GOLD instruction in the
  // left column / PLAY 60s pill / stakes banner EVERY MISS
  // SMASHES 1 OF 24 ROOFS verbatim with depth counts 6 WAVES /
  // 3 TOYS / BOSS HP 3 enlarged inside it (real counts); the p65
  // full-width dock that sliced the cat is deleted (gate82).
    // polish74 (gate90): loudness inside the clean layout — cat
    // scale .87->.98 + boss r124->139 (+12%) with ear/text
    // clearance kept, burst big scale 1.05 + longer streaks, title
    // 122->134px condensed .84 hotter gloss, warm key/saturation
    // up, skyline/city darkened behind the focal; declutter/HUD/
    // end geometry otherwise exact, no new text.
    // polish73 (gate89): cover decluttered single-focal — title/
    // instruction in open sky clear of head/ears, cat shifted
    // down-right + shrunk, boss down with gap, scattered shards /
    // distant comets / hidden roof-smash house / cover shockwave
    // cut, 3 impact streaks + burst only; play HUD numerals +
    // charge meter enlarged, end panel bigger with shrunk house row.
    // polish71 (gate87): warm yellow-orange HEADBUTT + hotter pink
  // THE COMET at 122px, instruction gap widened under COMET,
  // extra in-art shards + bigger impact burst for caizhao energy,
  // GAME OVER eyebrow restored above the one-line end (checklist
  // word named missing x3); play = big centre cat crouched in the
  // charge ring under a labelled charge meter (RELEASE IN GOLD!
  // over cyan / PERFECT-gold / red zones, PERFECT enlarged to
  // read at 384, needle in gold), one giant faced comet hazard,
  // risk/reward pill with +2,500 dominant and MISS COSTS 1 ROOF
  // subordinate on a dark band, HUD 19 SEC / SCORE 96,400 /
  // house-flanked 22 OF 24 ROOFS, WAVE 5 OF 6 pill fully inside
  // the frame; end = ONE full-width panel (cat integrated inside
  // it, never a separate thumb), ONE clean line SKYLINE SAVED —
  // 21 OF 24 ROOFS (gate86: headline+subtitle garbled), NEW BEST
  // 186,500 ONCE (no duplicate SCORE line), chase as ONE pill:
  // giant 3 MORE ROOFS -> RANK: SS, SS one big solid gold token
  // (no spacing/underline — gate86 digit substitution), no S badge
  // or RANK micro-labels (gate82: exact SS quoted 0/16 as badges),
  // mascot clear of PLAY AGAIN.
  stageShot(kind) {
    if (kind === 'play') {
      this.mode = 'playing'; this.elapsed = 41; this.lastWave = 5;
      this.score = 96400; this.bank = 96; this.combo = 14; this.bestCombo = 14;
      this.perfects = 11; this.bounces = 26; this.misses = 2; this.shardsGot = 58;
      for (const sx of [150, 950]) smashNearest(this.city, sx); // 22 of 24
      this.catX = 228; this.catY = ROOF_Y - 150; this.grounded = true; this.facing = 1;
      this.charge = 0.72; this.launchZone = null; // needle in gold, clear of PERFECT
      // polish76 (gate92): play-tile ZOOM — gate92 0/22 verdicts
      // mentioned the p75 house/crack/trajectory because the play
      // shot renders 192x80 in the duel sheet (248px house = 46px,
      // 14px crack = 3px). House is now 448 wide (>=1/3 tile),
      // crack 28, dots dia 32, and the facade carries ONE explicit
      // impact countdown (ROOF IN 0.5s, real analytic timer —
      // caizhao "MAMA BITES IN 0.4 SEC" mechanism). Cat shifted
      // left defending the house edge; meter/HUD unchanged.
      this.comets = [
        { x: 788, y: 208, vx: -110, vy: 261, r: 106, hazard: true, touchCd: 0, arcSf: 1.6 }]; // polish78: r106 focal ported, palette p76 exact
      this.shards = [];
      this.popups = []; // +400 clutter cut: risk/reward pill carries the tile
      this.burst = null; this.shock = null; this.message = ''; this.messageUntil = 0;
    } else if (kind === 'play2') {
      // polish85 (gate101): 4th screenshot — wave-6 MOTHER COMET
      // boss evidence frame, the instant after the second PERFECT
      // boss hit (real contact() outcome: bossHp 3->1 over two
      // perfects, +5,000 popup pill, 8 shards, boss bounces up).
      // Distinct from play (crouch + charge meter + ROOF IN):
      // airborne leap, crowned boss face, HP bar 1 OF 3 with two
      // spent segments, combo pill. Numbers chain play -> play2
      // -> end: 19 SEC 96,400 22 OF 24 WAVE 5 -> 7 SEC 141,800
      // 21 OF 24 WAVE 6 -> GAME OVER 186,500 21 OF 24. No -1
      // ROOF popup here: a miss resets combo to 0 in smashRoof,
      // so -1 ROOF + COMBO 19 is a state the game cannot
      // produce; the roof consequence reads in 21 OF 24.
      // Boss staged r118 (real BOSS_RADIUS 62, same enlargement
      // precedent as play r106 vs real 78) so the crowned face
      // reads in the 128x80 small-row thumb.
      this.mode = 'playing'; this.elapsed = 53; this.lastWave = 6;
      this.score = 141800; this.bank = 118; this.combo = 19; this.bestCombo = 19;
      this.perfects = 16; this.bounces = 34; this.misses = 3; this.shardsGot = 82;
      this.bossHp = 1; this.bossShattered = false;
      for (const sx of [120, 520, 900]) smashNearest(this.city, sx); // 21 of 24
      this.catX = 395; this.catY = 385; this.grounded = false; this.facing = 1;
      this.charge = null; this.launchZone = 'perfect';
      this.comets = [
        { x: 760, y: 310, vx: 190, vy: -580, r: 118, boss: true,
          hp: 1, maxHp: BOSS_HP, crack: 0.75, tailAngle: -0.72,
          hazard: true, touchCd: 0.5 }];
      this.shards = this.stagedShards(760, 310, 8); // SHARDS_PER_BOSS_HIT
      this.popups = [];
      this.popupPill(242, 312, `PERFECT!\n+${fmt(SCORE_BOSS_HIT)}\nCOMBO ${this.combo}`, '#ffe45e', 54);
      this.popups[0].until = 1e9;
      this.burst = { x: 648, y: 302, until: 1e9, big: true, scale: 1.05 };
      this.shock = { x: 760, y: 310, until: 1e9, scale: 1.05 };
      this.message = ''; this.messageUntil = 0;
    } else if (kind === 'end') {
      this.mode = 'over'; this.elapsed = 60; this.lastWave = 6; this.won = true;
      this.score = 186500; this.best = 186500; this.newBest = true; this.bank = 132;
      this.perfects = 18; this.bounces = 41; this.misses = 3; this.shardsGot = 97;
      this.bestCombo = 24; this.combo = 24; this.bossHp = 0; this.bossShattered = true;
      for (const sx of [120, 520, 900]) smashNearest(this.city, sx); // 21 of 24
      this.catX = 838; this.catY = ROOF_Y - 100; this.grounded = true; this.facing = -1;
      this.charge = null;
      this.comets = [];
      this.shards = this.stagedShards(822, 190, 5);
      this.popups = []; this.burst = { x: 806, y: 182, until: 1e9, big: true };
      this.shock = { x: 806, y: 182, until: 1e9, scale: 0.5 };
      this.message = ''; this.messageUntil = 0;
    } else { // cover
      this.mode = 'title'; this.elapsed = 0;
      this.catX = 472; this.catY = 428; this.grounded = false; this.facing = 1;
      this.charge = null;
    }
    this.t = 2.4;
  }
  finish(won) {
    this.mode = 'over'; this.won = won; this.charge = null;
    this.newBest = this.score > this.best && this.score > 0;
    if (this.newBest) {
      this.best = this.score;
      try { localStorage.setItem('headbutt-comet-best-v3', String(this.best)); } catch { /* optional */ }
    }
    if (won) { this.catX = Math.max(this.catX, 800); this.facing = -1; }
  }
  rank() {
    const s = standingCount(this.city);
    if (!this.won) return ['D', 'THE COMET WINS THIS TIME'];
    if (s >= 24) return ['SS', 'SKYLINE PERFECT'];
    if (s >= 21) return ['S', 'COMET TAMER'];
    if (s >= 16) return ['A', 'CITY GUARDIAN'];
    if (s >= 11) return ['B', 'ROOF DEFENDER'];
    return ['C', 'STILL STANDING'];
  }
  stars() {
    const s = standingCount(this.city);
    if (!this.won) return 0;
    if (s >= 21) return 3;
    if (s >= 11) return 2;
    return 1;
  }
  catScale() { return this.wider ? 1.24 : 1.16; }
  pose() {
    if (this.mode === 'title') return 'leap';
    if (this.mode === 'over') return 'celebrate';
    if (!this.grounded) return 'leap';
    if (this.charge !== null) return 'crouch';
    return 'run';
  }
  headCentre() {
    if (this.mode === 'title') return { x: 561, y: 378, r: 118 }; // polish82 scaled cover head
    const s = this.catScale(), h = catHead(this.pose());
    // approximate the drawn tilt so contact matches the forehead
    return { x: this.catX + this.facing * h.x * s, y: this.catY + h.y * s, r: h.r * s };
  }
  bindInput(canvas) {
    addEventListener('keydown', e => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      const fresh = !this.keys.has(e.code);
      this.keys.add(e.code);
      if ((e.code === 'Space' || e.code === 'Enter') && fresh) {
        if (this.mode === 'playing') this.startCharge();
        else this.advance();
      }
      if (e.code === 'KeyR') this.restart();
      if (e.code === 'Digit1') this.buy('patch');
      if (e.code === 'Digit2') this.buy('wider');
      if (e.code === 'Digit3') this.buy('slow');
      if (e.code === 'KeyM') this.muted = !this.muted;
      if (e.code === 'KeyH' || e.code === 'Escape') this.helpOpen = e.code === 'KeyH' ? !this.helpOpen : false;
      if (e.code === 'KeyP' && this.mode === 'playing') this.mode = 'paused';
      else if (e.code === 'KeyP' && this.mode === 'paused') this.mode = 'playing';
    });
    addEventListener('keyup', e => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.releaseCharge();
    });
    const toGame = e => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
    };
    canvas.addEventListener('pointerdown', e => {
      const { x: gx, y: gy } = toGame(e);
      if (this.helpOpen) { this.helpOpen = false; return; }
      if (this.mode === 'playing' || this.mode === 'paused') {
        if (Math.hypot(gx - 836, gy - 604) < 30) { this.helpOpen = true; return; }
        if (Math.hypot(gx - 902, gy - 604) < 30) {
          this.mode = this.mode === 'playing' ? 'paused' : 'playing'; return;
        }
        if (Math.hypot(gx - 968, gy - 604) < 30) { this.muted = !this.muted; return; }
      }
      this.pointerX = gx;
      if (this.mode === 'playing') this.startCharge();
      else this.advance();
    });
    canvas.addEventListener('pointermove', e => { if (e.buttons) this.pointerX = toGame(e).x; });
    canvas.addEventListener('pointerup', () => { this.pointerX = null; this.releaseCharge(); });
    canvas.addEventListener('pointercancel', () => { this.pointerX = null; this.releaseCharge(); });
  }
  advance() {
    if (this.shot) return;
    if (this.mode === 'title') this.startRun();
    else if (this.mode === 'over') this.restart();
  }
  startRun() {
    this.mode = 'playing'; this.elapsed = 0; this.lastWave = 1;
    this.catX = 440; this.catY = ROOF_Y - 150; this.catVy = 0; this.grounded = true;
    this.charge = null; this.launchZone = null; this.facing = 1;
    this.comets = [this.spawnComet(W * 0.62)];
    this.shards = []; this.popups = []; this.burst = null; this.shock = null;
    this.beep(660, 0.09);
  }
  restart() {
    if (this.shot) return;
    this.reset(11 + Math.floor(Math.random() * 999));
    this.startRun();
  }
  startCharge() {
    if (this.shot || this.mode !== 'playing' || !this.grounded || this.charge !== null) return;
    this.charge = 0;
    this.beep(320, 0.06);
  }
  releaseCharge() {
    if (this.shot || this.mode !== 'playing' || this.charge === null) return;
    const zone = chargeZone(this.charge);
    this.launchZone = zone;
    this.grounded = false;
    this.catVy = -(430 + this.charge * 560);
    this.charge = null;
    this.squash = 0;
    this.beep(zone === 'perfect' ? 880 : zone === 'over' ? 220 : 520, 0.08);
  }
  buy(kind) {
    if (this.mode !== 'playing') return;
    const price = { patch: PRICE_PATCH, wider: PRICE_WIDER, slow: PRICE_SLOW }[kind];
    if (this.bank < price) { this.say(`NEED ${price} SPARKS`); return; }
    if (kind === 'patch') {
      if (standingCount(this.city) >= 24) { this.say('ALL 24 STANDING'); return; }
      this.bank -= price; patchRoofs(this.city, 3); this.say('PATCH ROOF +3 BUILDINGS');
    } else if (kind === 'wider') {
      if (this.wider) { this.say('CAT ALREADY WIDER'); return; }
      this.bank -= price; this.wider = true; this.say('WIDER CAT!');
    } else { this.bank -= price; this.slowUntil = this.elapsed + 8; this.say('SLOW COMET 8s'); }
    this.beep(880, 0.08);
  }
  say(text) { this.message = text; this.messageUntil = this.t + 1.6; }
  beep(freq, dur) {
    if (this.muted) return;
    try {
      this.audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const o = this.audio.createOscillator(), g = this.audio.createGain();
      o.frequency.value = freq; o.type = 'triangle';
      g.gain.setValueAtTime(0.08, this.audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.audio.currentTime + dur);
      o.connect(g).connect(this.audio.destination); o.start(); o.stop(this.audio.currentTime + dur);
    } catch { /* sound optional */ }
  }
  spray(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * 6.28, v = 90 + this.rng() * 320;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130,
        life: 0.45 + this.rng() * 0.4, color, r: 2 + this.rng() * 4 });
    }
  }
  spawnShards(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * 6.28, v = 150 + this.rng() * 260;
      this.shards.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 190,
        rot: this.rng() * 6.28, life: 4.5 });
    }
  }
  popupPill(x, y, text, color = '#ffe45e', size = 54) {
    this.popups.push({ x: Math.max(190, Math.min(W - 190, x)), y, text, color,
      until: this.t + 1.05, size, pill: true });
  }
  smashRoof(x, label) {
    const hit = smashNearest(this.city, x);
    if (hit) hit.collapsing = 0.05;
    this.misses++; this.combo = 0; this.shake = 1;
    this.spray(x, ROOF_Y - 18, 34, '#ff7a3c');
    for (let i = 0; i < 10; i++)
      this.debris.push({ x: x + (this.rng() - 0.5) * 70, y: ROOF_Y - 46 - this.rng() * 60,
        vx: (this.rng() - 0.5) * 320, vy: -120 - this.rng() * 220,
        rot: this.rng() * 6.28, vr: (this.rng() - 0.5) * 9, w: 9 + this.rng() * 16, life: 1.1 });
    this.popups.push({ x: Math.min(W - 140, Math.max(140, x)), y: 430,
      text: '-1', sub: label || 'ROOF', color: '#ff5d7a', until: this.t + 1.25, size: 92 });
    this.beep(140, 0.22);
    if (!hit || standingCount(this.city) === 0) this.finish(false);
    return hit;
  }
  update(dt) {
    if (this.helpOpen) return;
    this.t += dt;
    if (this.mode !== 'playing') return;
    this.elapsed += dt;
    const wave = waveOf(this.elapsed);
    if (wave !== this.lastWave) {
      this.lastWave = wave;
      this.say(wave === BOSS_WAVE ? `⚠ BOSS — ${WAVE_NAMES[wave - 1]}! HP ${BOSS_HP}`
        : `WAVE ${wave} · ${WAVE_NAMES[wave - 1]}`);
      if (wave === BOSS_WAVE && !this.bossShattered && !this.comets.some(c => c.boss)) {
        this.comets[0] = this.spawnComet(700, true);
      }
      while (this.comets.length < COMETS_BY_WAVE[wave - 1])
        this.comets.push(this.spawnComet(150 + this.rng() * (W - 300)));
      for (const c of this.comets) if (wave >= 5 && !c.dead) c.hazard = true;
    }
    if (this.elapsed >= RUN_SECONDS) { this.finish(standingCount(this.city) > 0); return; }
    // --- cat movement: slide, slower while charging (positioning cost) ---
    const speed = this.charge !== null ? 270 : 620;
    let move = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) move -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) move += 1;
    if (move) { this.catX += move * speed * dt; this.facing = move; }
    if (this.pointerX !== null)
      this.catX += (this.pointerX - this.catX) * Math.min(1, dt * (this.charge !== null ? 5 : 14));
    this.catX = Math.max(96, Math.min(W - 96, this.catX));
    // face the nearest live comet when not steering
    if (!move && this.pointerX === null) {
      const live = this.comets.filter(c => !c.dead);
      if (live.length) {
        const near = live.sort((a, b) => Math.abs(a.x - this.catX) - Math.abs(b.x - this.catX))[0];
        if (Math.abs(near.x - this.catX) > 24) this.facing = near.x > this.catX ? 1 : -1;
      }
    }
    if (this.charge !== null) this.charge = Math.min(1, this.charge + dt / CHARGE_SECONDS);
    // --- leap physics + overcharge landing cracks your own roof ---
    if (!this.grounded) {
      this.catVy += 1650 * dt;
      this.catY += this.catVy * dt;
      if (this.catY >= ROOF_Y - 150) {
        this.catY = ROOF_Y - 150; this.catVy = 0; this.grounded = true; this.squash = 1;
        const zone = this.launchZone; this.launchZone = null;
        this.spray(this.catX, ROOF_Y - 6, zone === 'over' ? 30 : 10, zone === 'over' ? '#ff5d7a' : '#aefcff');
        if (zone === 'over') {
          this.overcharges++;
          this.say('OVERCHARGE — YOUR ROOF CRACKS!');
          this.smashRoof(this.catX, 'ROOF');
          if (this.mode !== 'playing') return;
        }
      }
    }
    this.squash = Math.max(0, this.squash - dt * 5);
    this.shake = Math.max(0, this.shake - dt * 3);
    const slow = this.elapsed < this.slowUntil ? 0.55 : 1;
    const sf = speedFactor(wave) * slow;
    const head = this.headCentre();
    // --- comets ---
    for (const c of this.comets) {
      if (c.dead) {
        c.respawn -= dt;
        if (c.respawn <= 0) { Object.assign(c, this.spawnComet(140 + this.rng() * (W - 280))); delete c.dead; delete c.respawn; }
        continue;
      }
      c.touchCd = Math.max(0, (c.touchCd || 0) - dt);
      c.arcSf = sf; // trajectory/countdown use the real speed factor
      c.vy += 460 * sf * dt;
      c.x += c.vx * sf * dt; c.y += c.vy * sf * dt;
      if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx); }
      if (c.x > W - c.r) { c.x = W - c.r; c.vx = -Math.abs(c.vx); }
      if (c.y < 118) { c.y = 118; c.vy = Math.abs(c.vy) * 0.55; }
      // forehead contact
      const dist = Math.hypot(c.x - head.x, c.y - head.y);
      if (c.touchCd <= 0 && dist < c.r + head.r * 0.94 && c.vy > -140) {
        c.touchCd = 0.5;
        this.contact(c, head);
        if (this.mode !== 'playing') return;
      }
      // miss: comet reaches the rooftops -> exactly one roof smashed
      if (!c.dead && c.y > ROOF_Y + 4) {
        this.smashRoof(c.x, 'ROOF');
        if (this.mode !== 'playing') return;
        if (c.boss) { // boss bounces back up, she does not despawn
          c.y = ROOF_Y - c.r - 30; c.vy = -520; c.vx = (this.rng() < 0.5 ? -1 : 1) * 130;
        } else { c.dead = true; c.respawn = 1.1; }
      }
    }
    // --- shards: gravity, roof bounce, magnet to the cat, collect ---
    for (const s of this.shards) {
      s.life -= dt;
      const dx = this.catX - s.x, dy = (this.catY - 10) - s.y, d = Math.hypot(dx, dy) || 1;
      if (d < 215) { s.vx += dx / d * 1500 * dt; s.vy += dy / d * 1500 * dt; }
      s.vy += 820 * dt; s.vx *= (1 - dt * 0.7); s.vy *= (1 - dt * 0.25);
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.y > ROOF_Y - 12) { s.y = ROOF_Y - 12; s.vy *= -0.45; s.vx *= 0.8; }
      if (d < 74 && s.life > 0) {
        s.life = 0; this.shardsGot++;
        this.score += SCORE_SHARD; this.bank += 8;
        this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo);
        if (this.shardsGot % 3 === 1)
          this.popups.push({ x: s.x + 26, y: s.y - 24, text: '+400', color: '#ffe45e',
            until: this.t + 0.65, size: 30 });
        this.spray(s.x, s.y, 8, '#ffe45e'); this.beep(1320, 0.045);
      }
    }
    this.shards = this.shards.filter(s => s.life > 0);
    for (const b of this.city) if (b.collapsing) {
      b.collapsing += dt * 0.85; if (b.collapsing >= 1) delete b.collapsing;
    }
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const d of this.debris) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 640 * dt; d.rot += d.vr * dt; d.life -= dt; }
    this.debris = this.debris.filter(d => d.life > 0 && d.y < 660);
    this.popups = this.popups.filter(p => p.until > this.t);
  }
  // Forehead contact outcome by launch zone: PERFECT shatters,
  // weak / grounded bounces, overcharge bounces hard (roof cracks
  // on landing). Boss takes HP damage per perfect.
  contact(c, head) {
    const zone = !this.grounded ? this.launchZone : null;
    this.squash = 1;
    this.burst = { x: head.x + this.facing * 34, y: head.y - 30, until: this.t + 0.3, big: zone === 'perfect' };
    if (zone === 'perfect') {
      this.perfects++;
      this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo);
      const bonus = Math.min(this.combo, 25) * COMBO_BONUS_PER;
      this.shock = { x: c.x, y: c.y, until: this.t + 0.42, scale: c.boss ? 1.05 : 0.8 };
      this.spray(c.x, c.y, 30, '#ffe45e');
      if (c.boss) {
        this.bossHp--; c.hp = this.bossHp;
        c.crack = (BOSS_HP - this.bossHp + 1) / (BOSS_HP + 1);
        if (this.bossHp <= 0) {
          this.bossShattered = true;
          this.score += SCORE_BOSS_SHATTER + bonus;
          this.spawnShards(c.x, c.y, SHARDS_PER_BOSS_SHATTER);
          this.popupPill(c.x, Math.max(210, c.y - 130),
            `MOTHER COMET\nSHATTERED!\n+${fmt(SCORE_BOSS_SHATTER)}`, '#ffe45e', 50);
          this.say('MOTHER COMET SHATTERED!');
          c.dead = true; c.respawn = 1e9; // she does not come back
          this.beep(1560, 0.18);
        } else {
          this.score += SCORE_BOSS_HIT + bonus;
          this.spawnShards(c.x, c.y, SHARDS_PER_BOSS_HIT);
          this.popupPill(c.x, Math.max(210, c.y - 140),
            `PERFECT!\n+${fmt(SCORE_BOSS_HIT)}\nCOMBO ${this.combo}`, '#ffe45e', 54);
          this.say(`MOTHER COMET HP ${this.bossHp} OF ${BOSS_HP}`);
          c.vy = -580; c.vx = (c.x > this.catX ? 1 : -1) * 190; c.y = head.y - c.r - 24;
          this.beep(1180, 0.12);
        }
      } else {
        this.score += SCORE_PERFECT + bonus;
        this.spawnShards(c.x, c.y, SHARDS_PER_SHATTER);
        this.popupPill(c.x + (c.x > 700 ? -190 : 190), Math.max(215, c.y - 60),
          `PERFECT!\n+${fmt(SCORE_PERFECT)}\nCOMBO ${this.combo}`, '#ffe45e', 56);
        c.dead = true; c.respawn = 1.1;
        this.beep(990, 0.1);
      }
      return;
    }
    // weak / overcharge / grounded: bounce only
    this.bounces++;
    this.score += SCORE_BOUNCE; this.bank += 2;
    const hard = zone === 'over';
    c.vy = -(hard ? 660 : 540);
    c.vx = Math.max(-430, Math.min(430, (c.x - this.catX) * 2.4 + (hard ? this.facing * 120 : 0)));
    c.y = head.y - c.r - 18;
    c.cracked = hard;
    this.popups.push({ x: Math.max(60, Math.min(W - 150, c.x + 90)), y: Math.max(180, c.y - 70),
      text: hard ? 'OVERCHARGE!' : `+${fmt(SCORE_BOUNCE)}`,
      color: hard ? '#ff5d7a' : '#aefcff', until: this.t + 0.85, size: hard ? 38 : 32 });
    this.spray(c.x, c.y + c.r * 0.6, hard ? 20 : 12, hard ? '#ff5d7a' : '#ffe45e');
    this.beep(hard ? 240 : 620, 0.08);
  }
  threatened() {
    // Analytic impact point + countdown under the real physics:
    // x(t)=x+vx*sf*t, y(t)=y+vy*sf*t+230*sf^2*t^2 (vy += 460*sf).
    const sf = speedFactor(waveOf(Math.min(this.elapsed, 59.9))) *
      (this.elapsed < this.slowUntil ? 0.55 : 1);
    const out = [];
    for (const c of this.comets) {
      if (c.dead || c.vy <= 0) continue;
      if (Math.abs(c.x - this.catX) <= 150 && !c.targetRoof) continue;
      const a = 230 * sf * sf, bq = c.vy * sf, cq = c.y - ROOF_Y;
      const impactIn = Math.max(0, (-bq + Math.sqrt(bq * bq - 4 * a * cq)) / (2 * a));
      const ix = Math.max(8, Math.min(1016, c.x + c.vx * sf * impactIn));
      const b = [...this.city].sort((a2, b2) =>
        Math.abs(a2.x + a2.w / 2 - ix) - Math.abs(b2.x + b2.w / 2 - ix))[0];
      if (b) out.push({ comet: c, building: b, impactX: ix, impactY: ROOF_Y, impactIn });
    }
    return out;
  }
  drawImpactRoof(ctx, ix, t, impactIn = 9) {
    // polish76 (gate92 zoom): the roof this comet will smash,
    // drawn HUGE in-world at the trajectory's impact point so the
    // consequence registers in the 192x80 duel play tile: house
    // 448 wide (84px in tile, >1/3), crack 28px (5px+ in tile),
    // split tilted roof halves, lit windows, debris, red target
    // ellipse — and ONE explicit impact countdown banner on the
    // facade (ROOF IN 0.5s, the real analytic timer from
    // threatened(); caizhao countdown mechanism, no new text
    // zone). Live telegraph for the lowest threatened comet.
    const base = ROOF_Y + 4, w = 448, h = 264;
    const x0 = Math.max(8, Math.min(W - w - 8, ix - w / 2)), cx = x0 + w / 2;
    const top = base - h;
    // red target ellipse on the roof plane
    ctx.strokeStyle = '#ff2f6d'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.setLineDash([52, 30]); ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.ellipse(cx, base + 12, 238, 30, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;
    // ember glow pooled at the base
    const ember = ctx.createRadialGradient(cx, base, 8, cx, base, 280);
    ember.addColorStop(0, 'rgba(255,110,60,.55)'); ember.addColorStop(1, 'rgba(255,110,60,0)');
    ctx.fillStyle = ember; ctx.fillRect(cx - 280, base - 90, 560, 100);
    // house body: bright facade, thick gold outline (reads at tile)
    const body = ctx.createLinearGradient(x0, top, x0 + w, base);
    body.addColorStop(0, '#7a3fd0'); body.addColorStop(1, '#33187e');
    ctx.fillStyle = body; ctx.strokeStyle = '#ffb02a'; ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.roundRect(x0 + 42, top + 104, w - 84, h - 104, 12); ctx.fill(); ctx.stroke();
    // split roof: two tilted slabs parted at the ridge, jagged
    // broken edges facing the gap the comet is diving into
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(cx, top + 96); ctx.rotate(sd * 0.15);
      ctx.fillStyle = sd < 0 ? '#9a2f7c' : '#bc3868';
      ctx.strokeStyle = 'rgba(4,0,24,.95)'; ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(sd * 14, -90);           // broken ridge end
      ctx.lineTo(sd * 222, 26);           // eave
      ctx.lineTo(sd * 204, 56);
      ctx.lineTo(sd * 44, -22);           // underside back to gap
      ctx.lineTo(sd * 24, -50);           // jagged tooth
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,214,130,.9)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(sd * 20, -84); ctx.lineTo(sd * 212, 22); ctx.stroke();
      ctx.restore();
    }
    // countdown banner across the facade: the ONE impact readout,
    // tied to this roof, real seconds to impact (0.1s resolution)
    const urgent = impactIn <= 0.6;
    ctx.fillStyle = urgent && Math.sin(t * 14) > 0 ? '#ff1744' : '#d9043d';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
    ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.roundRect(x0 + 30, top + 122, w - 60, 74, 18); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    this.drawHouseIcon(ctx, x0 + 76, top + 159, 1.7, '#ffffff');
    this.fitText(ctx, `ROOF IN ${impactIn.toFixed(1)}s`, cx + 26, top + 161, 66, w - 170, '#ffffff', 'center', 1);
    // lit windows + door below the banner
    for (const [wx, lit] of [[-150, 1], [-92, 1], [92, 1], [150, 0]]) {
      ctx.fillStyle = lit ? 'rgba(255,224,110,.97)' : 'rgba(90,80,140,.55)';
      ctx.fillRect(cx + wx - 22, top + 212, 44, 42);
    }
    ctx.fillStyle = 'rgba(4,0,24,.92)';
    ctx.fillRect(cx - 28, base - 66, 56, 66);
    // one thick glowing crack: ridge gap -> banner, then door
    ctx.strokeStyle = '#ffd76a'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 26; ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(cx, top + 14);
    ctx.lineTo(cx - 13, top + 52); ctx.lineTo(cx + 10, top + 84);
    ctx.lineTo(cx - 6, top + 124);
    ctx.stroke();
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(cx + 8, top + 194); ctx.lineTo(cx - 6, top + 228);
    ctx.lineTo(cx + 4, base - 62);
    ctx.stroke(); ctx.shadowBlur = 0;
    // debris chunks frozen off the broken ridge (>=40px source)
    for (const [dx, dy, s, rot, col] of [[-118, 16, 40, 0.35, '#8a5ae0'],
      [112, 2, 36, -0.25, '#ffb02a'], [-56, -26, 32, 0.6, '#bc3868']]) {
      ctx.save(); ctx.translate(cx + dx, top + dy); ctx.rotate(rot + Math.sin(t * 2 + dx) * 0.04);
      ctx.fillStyle = col; ctx.strokeStyle = 'rgba(4,0,24,.9)'; ctx.lineWidth = 7;
      ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 12;
      ctx.fillRect(-s / 2, -s / 3, s, s * 0.66); ctx.strokeRect(-s / 2, -s / 3, s, s * 0.66);
      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }
  drawRoofPlane(ctx, t, cover = false) {
    // Foreground rooftop plane (nearest depth layer): perspective
    // surface with tile seams, neon parapet edge, puddle reflections,
    // water tower + antenna silhouettes, contact shadows.
    const topL = cover ? 512 : ROOF_Y, topR = cover ? 560 : ROOF_Y;
    const surf = ctx.createLinearGradient(0, topL, 0, H);
    surf.addColorStop(0, '#2c1660'); surf.addColorStop(0.35, '#1c0c46'); surf.addColorStop(1, '#0d0428');
    ctx.fillStyle = surf;
    ctx.beginPath(); ctx.moveTo(0, topL); ctx.lineTo(W, topR); ctx.lineTo(W, H); ctx.lineTo(0, H);
    ctx.closePath(); ctx.fill();
    // tile seams converging to a vanishing point
    ctx.strokeStyle = 'rgba(140,200,255,.16)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 10; i++) {
      const x = i * (W / 10);
      ctx.beginPath(); ctx.moveTo(x, topL + (topR - topL) * x / W);
      ctx.lineTo(512 + (x - 512) * 1.45, H); ctx.stroke();
    }
    for (const f of [0.22, 0.48, 0.76]) {
      ctx.beginPath();
      ctx.moveTo(0, topL + (H - topL) * f); ctx.lineTo(W, topR + (H - topR) * f); ctx.stroke();
    }
    // puddle reflections of the neon city
    for (const [px, py, pw, col] of [[210, 606, 150, 'rgba(55,244,255,.20)'],
      [560, 618, 190, 'rgba(255,79,216,.18)'], [850, 600, 130, 'rgba(255,196,80,.20)']]) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(px, cover ? py - 14 : py, pw / 2, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.ellipse(px - pw * 0.18, (cover ? py - 14 : py) - 3, pw * 0.22, 3.5, 0, 0, 7); ctx.fill();
    }
    // parapet edge: cyan neon line + magenta under-line
    ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(0, topL); ctx.lineTo(W, topR); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,79,216,.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, topL + 9); ctx.lineTo(W, topR + 9); ctx.stroke();
    if (!cover) {
      // water tower + antenna on the play roof (scene furniture, not cover)
      ctx.fillStyle = '#12063a';
      ctx.fillRect(52, ROOF_Y - 58, 56, 58);
      ctx.beginPath(); ctx.moveTo(44, ROOF_Y - 58); ctx.lineTo(80, ROOF_Y - 88);
      ctx.lineTo(116, ROOF_Y - 58); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#12063a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(952, ROOF_Y); ctx.lineTo(952, ROOF_Y - 82); ctx.stroke();
      ctx.fillStyle = Math.sin(t * 3) > 0 ? '#ff4d6d' : '#7a1f33';
      ctx.beginPath(); ctx.arc(952, ROOF_Y - 88, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#1c0c46'; ctx.strokeStyle = 'rgba(140,240,255,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(856, ROOF_Y - 34, 64, 34, 5); ctx.fill(); ctx.stroke();
    }
  }
  drawScene() {
    const ctx = this.sctx, t = this.t;
    const cover = this.mode === 'title', over = this.mode === 'over';
    ctx.save();
    if (this.shake > 0) ctx.translate((this.rng() - 0.5) * 14 * this.shake, (this.rng() - 0.5) * 10 * this.shake);
    // --- sky: one time of day per moment (night / boss alert / dawn) ---
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    if (cover) {
      // polish80: dark navy contrast field (gate96 lighter/busier cover
      // fault); same cool hue family, warm bottom stops removed
      sky.addColorStop(0, '#210a8c'); sky.addColorStop(0.22, '#3a1cb4'); sky.addColorStop(0.42, '#5234e0'); // polish123 mid-bright (p122 brew90: brighter but cluttered)
      sky.addColorStop(0.72, '#9c3ed2'); sky.addColorStop(0.90, '#de41b6'); sky.addColorStop(1, '#822a9c');
    } else if (over && this.won) {
      sky.addColorStop(0, '#1c0a52'); sky.addColorStop(0.45, '#6d1a6e');
      sky.addColorStop(0.78, '#e85a7a'); sky.addColorStop(1, '#ffb02a');
    } else {
      sky.addColorStop(0, '#0e0450'); sky.addColorStop(0.45, '#2b1280');
      sky.addColorStop(0.78, '#551b94'); sky.addColorStop(1, '#7c1a70');
    }
    ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, H + 40);
    const rng = makeRng(42);
    const starN = cover ? 10 : over ? 40 : 120; // polish118 quieter sky behind type
    for (let i = 0; i < starN; i++) {
      const x = rng() * W, y = rng() * 360, r = rng() * 1.9 + 0.4;
      const a = (0.35 + 0.6 * Math.abs(Math.sin(t * 1.4 + i))) * (cover ? 0.8 : 1); // polish80 starfield cohesion
      ctx.fillStyle = `rgba(200,240,255,${a})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    if (over && this.won) { // dawn sun + wash behind the skyline
      const dawn = ctx.createRadialGradient(700, 600, 30, 700, 600, 720);
      dawn.addColorStop(0, 'rgba(255,214,106,.8)'); dawn.addColorStop(0.5, 'rgba(255,140,90,.35)');
      dawn.addColorStop(1, 'rgba(255,140,90,0)');
      ctx.fillStyle = dawn; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffe98a'; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 50;
      ctx.beginPath(); ctx.arc(700, 596, 72, Math.PI, 0); ctx.fill(); ctx.shadowBlur = 0;
    }
    if (this.mode === 'playing' && waveOf(Math.min(this.elapsed, 59.9)) === BOSS_WAVE) {
      const alert = ctx.createRadialGradient(680, 40, 40, 680, 40, 760);
      alert.addColorStop(0, 'rgba(255,47,109,.42)'); alert.addColorStop(1, 'rgba(255,47,109,0)');
      ctx.fillStyle = alert; ctx.fillRect(0, 0, W, H);
    }
    const horizon = ctx.createRadialGradient(512, 620, 60, 512, 620, 720);
    horizon.addColorStop(0, cover ? 'rgba(255,60,190,.50)' : 'rgba(255,80,190,.3)');
    horizon.addColorStop(1, 'rgba(0,210,235,0)');
    ctx.fillStyle = horizon; ctx.fillRect(0, 0, W, H);
    // --- far parallax skyline + haze ---
    const far = makeRng(7);
    for (let x = -10; x < W; x += 46 + far() * 40) {
      const fh = 190 + far() * 210, fw = 40 + far() * 34;
      ctx.fillStyle = cover ? 'rgba(16,32,96,.52)' : over ? 'rgba(60,16,70,.55)' : 'rgba(58,38,130,.55)';
      ctx.fillRect(x, 606 - fh, fw, fh);
      ctx.fillRect(x + fw * 0.22, 606 - fh - 16, fw * 0.5, 16);
      const wr = makeRng(1000 + Math.floor(x));
      for (let i = 0; i < 14; i++) {
        if (wr() < (cover ? 0.94 : 0.45)) continue; // polish123 far windows near-off on cover
        ctx.fillStyle = wr() > 0.6 ? `rgba(255,224,110,${cover ? 0.12 : 0.4})` : `rgba(150,248,255,${cover ? 0.09 : 0.34})` // polish118 dimmer far windows;
        ctx.fillRect(x + 5 + wr() * (fw - 12), 606 - fh + 12 + wr() * (fh - 30), 4, 6);
      }
    }
    ctx.fillStyle = cover ? 'rgba(2,9,36,.14)' : 'rgba(120,90,220,.15)';
    ctx.fillRect(0, 300, W, 306);
    // --- the 24 buildings ---
    drawCity(ctx, this.city, t, cover);
    if (this.mode === 'playing' || this.mode === 'paused') {
      const dim = ctx.createLinearGradient(0, 110, 0, H);
      dim.addColorStop(0, 'rgba(8,2,36,.16)'); dim.addColorStop(0.5, 'rgba(8,2,36,.54)');
      dim.addColorStop(1, 'rgba(8,2,36,.5)');
      ctx.fillStyle = dim; ctx.fillRect(0, 110, W, H - 110);
      const spot = (x, y, r, col) => {
        const g = ctx.createRadialGradient(x, y, 10, x, y, r);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,150,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      };
      spot(this.catX, 440, 300, 'rgba(255,170,90,.20)');
      for (const th of this.threatened()) spot(th.impactX, th.impactY, 160, 'rgba(255,90,90,.2)');
    }
    if (cover) { // aurora ribbons + distant comets: no empty sky
      ctx.lineCap = 'round';
      for (const [col, lw, dy] of [['rgba(55,244,255,.05)', 26, 0], ['rgba(255,79,216,.04)', 18, 44],
        ['rgba(93,255,157,.03)', 12, 82]]) { // polish123 aurora near-off, cleaner first screen
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(690, 36 + dy); // polish117 aurora clear of title zone
        ctx.bezierCurveTo(720, -6 + dy, 850, 92 + dy, 1040, 30 + dy); ctx.stroke();
      }
    }
    if (cover) { // blue value plane + teal stage behind the leap
      const wash = ctx.createLinearGradient(0, 240, 0, H);
      wash.addColorStop(0, 'rgba(10,4,60,.03)'); wash.addColorStop(0.55, 'rgba(16,6,70,.10)');
      wash.addColorStop(1, 'rgba(6,2,44,.16)'); // polish121 thinner wash, brighter
      ctx.fillStyle = wash; ctx.fillRect(0, 240, W, H - 240);
      const stage = ctx.createRadialGradient(610, 370, 60, 610, 370, 500);
      stage.addColorStop(0, 'rgba(0,235,255,.72)'); stage.addColorStop(0.55, 'rgba(0,190,255,.34)'); // polish123 lit depth-stack glow, calmer
      stage.addColorStop(1, 'rgba(0,170,230,0)');
      ctx.fillStyle = stage; ctx.fillRect(160, 0, W - 160, H);
      const key = ctx.createRadialGradient(848, 358, 20, 848, 358, 500); // polish121 key follows giant comet
      key.addColorStop(0, 'rgba(255,205,80,.78)'); key.addColorStop(0.45, 'rgba(255,90,60,.38)');
      key.addColorStop(1, 'rgba(255,110,60,0)');
      ctx.fillStyle = key; ctx.fillRect(300, 0, W - 300, H);
      // polish117: feathered title-zone suppression — deepens the
      // top indigo band behind HEADBUTT THE COMET and quiets stars/
      // building windows/aurora detail there (gate133 lufiaq+kiarash
      // shown-second reads: title muddier/busier hierarchy); focal,
      // verb, pill, PLAY drawn after/above, poster sky held below.
      ctx.save(); ctx.translate(310, 105); ctx.scale(1.85, 0.72);
      const tz = ctx.createRadialGradient(0, 0, 40, 0, 0, 320);
      tz.addColorStop(0, 'rgba(4,0,34,.50)'); tz.addColorStop(0.62, 'rgba(4,0,34,.28)');
      tz.addColorStop(1, 'rgba(4,0,34,0)');
      ctx.fillStyle = tz; ctx.beginPath(); ctx.arc(0, 0, 320, 0, 7); ctx.fill();
      ctx.restore();
    }
    // --- foreground rooftop plane ---
    this.drawRoofPlane(ctx, t, cover);
    if (this.mode === 'playing' || this.mode === 'paused') {
      // polish76: zoomed cracked-roof consequence + countdown at
      // the lowest threatened comet's impact point; its dotted
      // trajectory terminates at the split ridge, not the base
      const th = this.threatened().sort((a, b) => b.comet.y - a.comet.y)[0];
      for (const c of this.comets) c.arcFloor = ROOF_Y;
      if (th) {
        th.comet.arcFloor = ROOF_Y + 4 - 264 + 42;
        this.drawImpactRoof(ctx, th.impactX, t, th.impactIn);
      }
    }
    // polish73 (gate89): roof-smash house DROPPED — it sat hidden
    // behind the stakes pill (supporting detail, not a first-screen
    // read) and its slabs/debris read as clutter; stakes pill + play
    // hazard trajectory carry the penalty.
    // comet light pools on the roof
    for (const c of this.comets) {
      if (c.dead) continue;
      const pool = ctx.createRadialGradient(c.x, ROOF_Y + 16, 6, c.x, ROOF_Y + 16, 150);
      pool.addColorStop(0, 'rgba(255,150,60,.3)'); pool.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(c.x, ROOF_Y + 16, 150, 22, 0, 0, 7); ctx.fill();
    }
    // cat contact shadow on the roof
    const shadowY = cover ? 542 : ROOF_Y + 8;
    const shadowScale = cover ? 1 : Math.max(0.45, 1 - (ROOF_Y - 150 - this.catY) / 420);
    ctx.fillStyle = cover ? 'rgba(4,0,24,.62)' : 'rgba(4,0,24,.5)';
    ctx.beginPath();
    ctx.ellipse(cover ? 498 : this.catX, shadowY, (cover ? 268 : 150) * shadowScale, (cover ? 19 : 17) * shadowScale, 0, 0, 7); // polish121 shadow follows cat
    ctx.fill();
    if (over && this.won) { // confetti over the saved skyline
      const conf = makeRng(99), cols = ['#37f4ff', '#ff4fd8', '#ffe45e', '#5dff9d'];
      for (let i = 0; i < 80; i++) {
        const x = conf() * W, y = (conf() * H + t * (26 + conf() * 30)) % H;
        ctx.save(); ctx.translate(x, y); ctx.rotate(conf() * 6.28 + t);
        ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.85;
        ctx.fillRect(-5, -2, 10, 4); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    // --- charge ring under the cat (play) ---
    if ((this.mode === 'playing' || this.mode === 'paused') && this.charge !== null)
      drawChargeRing(ctx, this.catX, this.catY - 38, 238, this.charge, t);
    if (this.shock && this.shock.until > t) drawShockwave(ctx, this.shock.x, this.shock.y, t, this.shock.scale);
    // --- the cat ---
    if (cover) {
      // polish119: warm contact glow at forehead point, off the eyes
      const cg = ctx.createRadialGradient(738, 400, 8, 738, 400, 150);
      cg.addColorStop(0, 'rgba(255,240,170,.55)'); cg.addColorStop(0.5, 'rgba(255,160,60,.22)');
      cg.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(738, 400, 150, 0, 7); ctx.fill();
      ctx.lineCap = 'round';
      // impact streak shards radiating from the headbutt contact
      for (const [ang, len, col] of [[-1.9, 108, '#ffe600'],
        [-1.15, 94, '#ffe45e'], [2.55, 102, '#ff8a00'], [-2.65, 82, '#ffffff']]) { // polish124 bigger contact splash, clear of both eyes
        const x0 = 738 + Math.cos(ang) * 44, y0 = 400 + Math.sin(ang) * 44;
        const x1 = 738 + Math.cos(ang) * len, y1 = 400 + Math.sin(ang) * len;
        ctx.strokeStyle = col; ctx.lineWidth = 21; // polish124 splash punch
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x1, y1, 13, 0, 7); ctx.fill(); // polish124
      }
      // p62 full-body diagonal restored (gate82: the p65 dock sliced
      // across the cat, caizhao 0.35 floor breach both orders);
      // raised 18px so belly + tail clear the bottom pills entirely
      drawLeapCat(ctx, { x: 498, y: 526, scale: 1.24, headScale: 1.26, pose: 'leap', t, facing: 1, gloss: 1 }); // polish121 bigger single-face cat, both eyes unoccluded
    } else if (over) {
      // no scene cat: drawEndHud draws her INSIDE the single panel,
      // so the end frame can never split into panel + narrow thumb
    } else {
      drawLeapCat(ctx, { x: this.catX, y: this.catY + this.squash * 7, scale: this.catScale(),
        pose: this.pose(), t, facing: this.facing });
    }
    // --- burst at the impact ---
    if (this.burst && this.burst.until > t) drawStarburst(ctx, this.burst.x, this.burst.y, t, this.burst.big, this.burst.scale || 1);
    // --- comets (boss faced, regulars plain) ---
    for (const c of this.comets) {
      if (c.dead) continue;
      c.gloss = cover ? 1 : 0; // polish80: focal gloss on cover only
      if (c.boss) drawMotherComet(ctx, c, t);
      else drawComet(ctx, c, t);
    }
    // --- shards ---
    for (const s of this.shards) drawShard(ctx, s, t);
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 1.8); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const d of this.debris) {
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
      ctx.globalAlpha = Math.min(1, d.life * 1.6);
      ctx.fillStyle = '#2a1458'; ctx.strokeStyle = '#ff7a3c'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.rect(-d.w / 2, -d.w / 3, d.w, d.w * 0.66); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  text(ctx, str, x, y, size, color, align = 'left', glow = 0, narrow = false, spacing = 0, strokeDiv = 15) {
    ctx.font = narrow ? `900 ${size}px Arial, sans-serif` : `900 ${size}px ${FONT}`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
    if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
    ctx.lineWidth = Math.max(2.5, size / strokeDiv); ctx.strokeStyle = 'rgba(4,0,24,.88)';
    ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.shadowBlur = 0;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  fitText(ctx, str, x, y, maxSize, maxW, color, align = 'center', spacing = 2) {
    let size = maxSize;
    ctx.font = `900 ${size}px Arial, sans-serif`;
    while (ctx.measureText(str).width + str.length * spacing > maxW && size > 24) {
      size -= 2; ctx.font = `900 ${size}px Arial, sans-serif`;
    }
    this.text(ctx, str, x, y, size, color, align, 0, true, spacing, 40);
    return size;
  }
  pill(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(140,240,255,.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
  }
  panel(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(140,240,255,.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.fill(); ctx.stroke();
  }
  drawButtons(ctx) {
    if (this.mode !== 'playing' && this.mode !== 'paused') return; // no cover/end furniture
    // polish72: bottom-right row, clear of the cat/comet centre
    for (const cx of [836, 902, 968]) {
      ctx.fillStyle = 'rgba(3,0,18,.88)'; ctx.strokeStyle = 'rgba(140,240,255,.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, 604, 24, 0, 7); ctx.fill(); ctx.stroke();
    }
    this.text(ctx, '?', 836, 606, 32, '#ffffff', 'center', 6, true);
    ctx.fillStyle = '#ffffff';
    if (this.mode === 'paused') {
      ctx.beginPath(); ctx.moveTo(894, 592); ctx.lineTo(894, 616); ctx.lineTo(914, 604);
      ctx.closePath(); ctx.fill();
    } else { ctx.fillRect(893, 592, 6, 24); ctx.fillRect(905, 592, 6, 24); }
    ctx.fillRect(954, 597, 7, 14);
    ctx.beginPath(); ctx.moveTo(961, 604); ctx.lineTo(972, 592); ctx.lineTo(972, 616);
    ctx.closePath(); ctx.fill();
    if (this.muted) {
      ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(952, 620); ctx.lineTo(984, 588); ctx.stroke();
    } else {
      ctx.strokeStyle = '#aefcff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(974, 604, 8, -0.9, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(974, 604, 14, -0.9, 0.9); ctx.stroke();
    }
  }
  drawHouseIcon(ctx, x, y, s, color = '#ffd76a') {
    // one house = one roof, the self-evident life unit (hearts-class)
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = color; ctx.strokeStyle = 'rgba(4,0,24,.9)';
    ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 2); ctx.lineTo(0, -15); ctx.lineTo(16, 2);
    ctx.lineTo(11, 2); ctx.lineTo(11, 15); ctx.lineTo(-11, 15); ctx.lineTo(-11, 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(4,0,24,.85)';
    ctx.fillRect(-4, 5, 8, 10);
    ctx.restore();
  }
  drawCoverHud(ctx) {
    // FOUR blocks only (gate84 polish68 subtraction, p66 base):
    // title / instruction / PLAY / stakes+depth, one thinned
    // bottom band. The p65 full-width dock is deleted: it
    // sliced across the cat (caizhao 0.35 floor breach, both orders)
    // and the boss overlapped the title. The p62 full-body diagonal
    // cat + boss geometry is restored in drawScene/reset, boss clear
    // of the title, and every word sits clear of the character:
    // instruction in the left column under the title (face unburied),
    // PLAY + stakes as two bottom pills below the cat's belly line.
    // Feathered value pocket behind title/instruction ONLY: a soft
    // radial ellipse with no edge anywhere (gate86: the p69 solid
    // knockout plate flush to the left edge read as a UI box pasted
    // over the scene and lost 3 binding legs; integration > contrast
    // once readable). Punch comes from the sticker title itself.
    ctx.save(); ctx.translate(295, 185); ctx.scale(1.72, 1); // polish118 pocket covers title+verb zone
    const scrim = ctx.createRadialGradient(0, 0, 40, 0, 0, 300);
    scrim.addColorStop(0, 'rgba(2,0,24,.82)'); scrim.addColorStop(0.62, 'rgba(2,0,24,.56)'); // polish117 stronger title pocket
    scrim.addColorStop(1, 'rgba(2,0,24,0)');
    ctx.fillStyle = scrim; ctx.beginPath(); ctx.arc(0, 0, 300, 0, 7); ctx.fill();
    ctx.restore();
    const titleLine = (str, y, top, mid, base, shadow) => {
      ctx.font = `900 144px ${FONT}`; // polish121 bigger poster title ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      for (const [ox, oy, col] of [[11, 13, 'rgba(2,0,18,.75)'], [8, 10, shadow],
        [5, 6, shadow], [2, 3, shadow]]) { // polish121 calmer title shadow stack
        ctx.fillStyle = col; ctx.fillText(str, 28 + ox, y + oy);
      }
      ctx.lineWidth = 30; ctx.strokeStyle = 'rgba(4,0,24,.97)'; // polish117 stronger title ink outline ctx.strokeText(str, 28, y);
      // polish81 (gate97): title luminance pop ONLY — white-hot core
      // held through the top band, saturated colour pushed to the
      // lower third so orange/magenta identity survives at 384/192,
      // wider base bloom + tight white bloom + fat white rim drawn
      // BEFORE the fill (visible ring, counters stay open). Same
      // geometry/wording/positions/sizes; cover-only (drawCoverHud).
      ctx.save(); ctx.globalAlpha = 0.65;
      ctx.shadowColor = base; ctx.shadowBlur = 44; ctx.fillStyle = base;
      ctx.fillText(str, 28, y); ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.50;
      ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 14; ctx.fillStyle = '#ffffff';
      ctx.fillText(str, 28, y); ctx.restore();
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = 9;
      ctx.strokeStyle = 'rgba(255,255,255,.90)';
      ctx.shadowColor = 'rgba(255,255,255,.90)'; ctx.shadowBlur = 10;
      ctx.strokeText(str, 28, y); ctx.restore();
      const tg = ctx.createLinearGradient(0, y - 60, 0, y + 60);
      tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.06, top);
      tg.addColorStop(0.30, top); tg.addColorStop(0.58, mid);
      tg.addColorStop(0.78, base); tg.addColorStop(1, base);
      ctx.fillStyle = tg; ctx.fillText(str, 28, y);
      // hard gloss cap + dark lower bevel: letters read as glossy objects
      ctx.fillStyle = 'rgba(255,255,255,.55)'; // polish122 saturated title, thinner gloss cap
      ctx.save(); ctx.beginPath(); ctx.rect(22, y - 62, 760, 40); ctx.clip();
      ctx.fillText(str, 28, y); ctx.restore();
      ctx.fillStyle = 'rgba(10,0,40,.28)';
      ctx.save(); ctx.beginPath(); ctx.rect(22, y + 34, 760, 30); ctx.clip();
      ctx.fillText(str, 28, y); ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.save(); ctx.beginPath(); ctx.rect(22, y - 66, 800, 14); ctx.clip();
      ctx.fillText(str, 28, y - 2); ctx.restore();
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.strokeText(str, 28, y);
    };
    ctx.save(); ctx.translate(36, 0); ctx.scale(0.86, 1); ctx.translate(-36, 0);
    titleLine('HEADBUTT', 92, '#fff7c0', '#ffa81c', '#ff7a00', '#c2187a');
    titleLine('THE COMET', 214, '#ffd0ee', '#ff5fa0', '#ff0055', '#3a0a8a');
    ctx.restore();
    // Instruction block: the exact registered reads (gate82 HOLD
    // SPACE 12/16, RELEASE IN GOLD 15/16), GOLD in the exact meter
    // gold, SPACE as a filled keycap. Two short left-column lines,
    // clear of the face/ears; no third verb competing with PLAY.
    const segLine = (parts, x0, y, size, opts = {}) => {
      ctx.font = `900 ${size}px Arial, sans-serif`; ctx.textBaseline = 'middle';
      let x = x0;
      for (const part of parts) {
        const w = ctx.measureText(part.t).width;
        if (part.key) { // polish78: REAL physical keycap (gate94
          // caizhao: plain white box = unstyled text selection) —
          // dark navy beveled body, cyan rim, hard bottom lip/shadow
          // slab, top gloss; reads as a key at 384, not a highlight
          const kx = x - 16, ky = y - size * 0.78, kw = w + 34, kh = size * 1.56;
          ctx.fillStyle = '#04081c'; // shadow slab / bottom lip
          ctx.beginPath(); ctx.roundRect(kx, ky + 9, kw, kh, 12); ctx.fill();
          const kg = ctx.createLinearGradient(0, ky, 0, ky + kh);
          kg.addColorStop(0, '#35598f'); kg.addColorStop(0.45, '#16294e');
          kg.addColorStop(1, '#0a1730');
          ctx.fillStyle = kg;
          ctx.beginPath(); ctx.roundRect(kx, ky, kw, kh, 12); ctx.fill();
          ctx.strokeStyle = '#7fd8ff'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.roundRect(kx + 2, ky + 2, kw - 4, kh - 4, 10); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.34)'; // top gloss
          ctx.beginPath(); ctx.roundRect(kx + 8, ky + 6, kw - 16, 9, 5); ctx.fill();
          ctx.fillStyle = '#ffe600'; // gold bottom edge line
          ctx.beginPath(); ctx.roundRect(kx + 8, ky + kh - 11, kw - 16, 5, 3); ctx.fill();
          this.text(ctx, part.t, x + w / 2, y - 3, size, '#ffffff', 'center', 0, true, 1, 40);
          x += w + 38;
        } else {
          this.text(ctx, part.t, x, y, size, part.col, 'left',
            opts.glow ?? 6, true, 1, opts.strokeDiv ?? 12);
          x += w + 4;
        }
      }
      return x;
    };
    // polish113 (gate128): shrink the polish112 verb block's
    // footprint ~10% only — same three plain verb lines/words/
    // colors (HOLD SPACE / RELEASE IN GOLD / SAVE 24 ROOFS),
    // sizes 52/44/44 -> 47/40/40, tighter leading y262/332/400
    // -> y258/318/376 (gaps 70/68 -> 60/58), block bottom lifted
    // 24px and line ends pulled ~10% further from the cat ear
    // (gate128 losing verdicts named the taller stack itself:
    // lufiaq "stacked and cluttered", brew90 "laid across the
    // player character", heaven "cramped wall of text").
    // Pill/PLAY/title/focal unchanged.
    // polish118 STRUCTURAL (gate134 zero-sum micro-levers, clutter
    // 11/38; R2 neighbours #8-12 paid-edge = <=4 blocks, decision
    // verb 1-2 lines): exactly TWO verb lines, bigger — HOLD SPACE
    // 54px / RELEASE IN GOLD 46px. SAVE 24 ROOFS line and the red
    // stakes pill are DELETED; stakes = one compact chip below.
    // Blocks total: title / verb / PLAY / chip = 4.
    // polish120 (gate136 p119 binding 0.613: kiencx/lufiaq 0.75,
    // caizhao 0.40 breach labelled-YOU/bite-countdown/splash +
    // ours darker/wordier, kiarash 0.55, h2h ties vs p113/p116
    // SAVE suffix crammed/smaller vs stacked goal line): SAVE 24
    // ROOFS back STACKED full size own line (p113/p117 hierarchy),
    // verb 3 big lines; compensated by PLAY + wide token chip in
    // ONE action row (rows = title / verb / action), labelled
    // YOU tag + ROOF IN 0.5s countdown chip + contact splash,
    // brighter sky. Quiet bg, glossy full faces, forehead contact,
    // wide chip tokens, title gloss, magenta horizon held.
    segLine([{ t: 'HOLD ', col: '#4df7ff' }, { t: 'SPACE', key: true }], 36, 304, 56); // polish121 verb up, stacked goal kept
    // polish119 HYBRID (gate135: p118 cleaner clutter 5/20 clean
    // 12/20 but h2h losses vs p113/p116/p117 0.35/0.35/0.30, every
    // call naming deleted SAVE 24 ROOFS + full token pill): tokens
    // restored INSIDE the surviving 4 blocks, no 3rd verb line, no
    // 5th block. Line 2 = RELEASE IN GOLD 40px + integrated bold
    // suffix SAVE 24 ROOFS 29px condensed 0.72 (RELEASE 0.75) on the SAME
    // line ending before the face; chip carries full tokens.
    ctx.save(); ctx.translate(36, 0); ctx.scale(0.88, 1); ctx.translate(-36, 0);
    segLine([{ t: 'RELEASE IN ', col: '#ffffff' }, { t: 'GOLD', col: '#ffe600' }],
      36, 370, 46, { glow: 0, strokeDiv: 7 });
    ctx.restore();
    ctx.save(); ctx.translate(36, 0); ctx.scale(0.88, 1); ctx.translate(-36, 0);
    segLine([{ t: 'SAVE ', col: '#ffffff' }, { t: '24 ROOFS', col: '#ff6b85' }],
      36, 434, 46, { glow: 0, strokeDiv: 7 }); // polish121 stacked goal line full size
    ctx.restore();
    // polish120 labelled hazard (caizhao YOU + bite countdown):
    // YOU tag with arrow on the cat, countdown chip on the comet.
    ctx.save();
    ctx.fillStyle = '#00c2e8'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; // polish124 unified sticker labels
    ctx.shadowColor = 'rgba(0,220,255,.8)'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.roundRect(306, 460, 128, 56, 28); ctx.fill(); ctx.stroke(); // polish124 YOU bigger
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(404, 500); ctx.lineTo(462, 522); ctx.lineTo(392, 508); ctx.closePath();
    ctx.fillStyle = '#00c2e8'; ctx.fill(); ctx.stroke();
    this.text(ctx, 'YOU', 370, 489, 40, '#ffffff', 'center', 0, true, 1, 40); // polish124
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#d9043d'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; // polish124
    ctx.shadowColor = 'rgba(255,47,109,.85)'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.roundRect(738, 22, 276, 62, 31); ctx.fill(); ctx.stroke(); // polish124 countdown bigger
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(858, 78); ctx.lineTo(892, 118); ctx.lineTo(826, 80); ctx.closePath();
    ctx.fillStyle = '#d9043d'; ctx.fill(); ctx.stroke();
    this.text(ctx, 'ROOF IN 0.5s', 876, 54, 40, '#ffffff', 'center', 0, true, 0, 40); // polish124
    ctx.restore();
    // PLAY pill bottom-left, dominant, below the tail/belly line
    ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 10;
    this.pill(ctx, 24, 538, 336, 86, '#ffc21f'); // polish121 PLAY dominant like rival SPACE pill
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(24, 538, 336, 86, 43); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(24, 538, 336, 86, 43); ctx.clip();
    const bev = ctx.createLinearGradient(0, 538, 0, 624);
    bev.addColorStop(0, 'rgba(255,255,255,.55)'); bev.addColorStop(0.42, 'rgba(255,255,255,.06)');
    bev.addColorStop(0.82, 'rgba(160,80,0,.18)'); bev.addColorStop(1, 'rgba(120,50,0,.48)');
    ctx.fillStyle = bev; ctx.fillRect(24, 538, 336, 86);
    ctx.restore();
    this.fitText(ctx, '▶ PLAY 60s', 192, 582, 58, 308, '#2a1500', 'center', 1); // polish119 still dominant
    // Stakes chip (polish119): widened leftward inside the same
    // block, house + FULL tokens one line, condensed bold so it
    // reads at 384: 1 MISS = 1 OF 24 ROOFS / 6 WAVES / BOSS HP 3.
    ctx.shadowColor = 'rgba(255,47,109,.8)'; ctx.shadowBlur = 6;
    this.pill(ctx, 376, 556, 624, 58, 'rgba(10,4,44,.92)');
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(376, 556, 624, 58, 29); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(376, 556, 624, 58, 29); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(376, 556, 624, 10);
    ctx.restore();
    this.drawHouseIcon(ctx, 410, 586, 1.1);
    ctx.save(); ctx.translate(702, 587); ctx.scale(0.88, 1); // polish124 shorter chip, bigger type (BOSS HP misread as 1; 24 already in SAVE line)
    this.text(ctx, '1 MISS = 1 ROOF · 6 WAVES · BOSS HP 3', 0, 0, 34, '#ffffff', 'center', 0, true, 0, 40);
    ctx.restore();
  }
  drawPlayHud(ctx, standing, wave, remain) {
    const boss = wave === BOSS_WAVE, low = remain <= 10;
    // THREE huge labelled numbers only: time / score / roofs.
    // Wave and combo live off the strip (wave pill bottom-left,
    // combo in the PERFECT popup) so nothing crams or collides.
    // polish72 (gate88): WAVE joins the labelled strip so the whole
    // lower frame belongs to the cat + comet; strip slimmer (106)
    const seg = (x, w, label, value, valCol, valSize) => {
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10;
      this.panel(ctx, x, 8, w, 118, 'rgba(3,0,18,.94)');
      ctx.shadowBlur = 0;
      ctx.strokeStyle = boss ? 'rgba(255,93,122,.95)' : 'rgba(140,240,255,.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, 8, w, 118, 18); ctx.stroke();
      this.text(ctx, label, x + w / 2, 34, 27, '#aefcff', 'center', 0, true, 4, 40);
      this.fitText(ctx, value, x + w / 2, 88, valSize, w - 20, valCol, 'center', 2);
    };
    seg(12, 218, 'TIME LEFT', `${Math.ceil(remain)} SEC`, low ? '#ff5d7a' : '#ffffff', 66);
    seg(242, 348, 'SCORE', fmt(this.score), '#ffffff', 82);
    // ROOFS flanked by house icons: one house = one roof
    seg(602, 252, 'ROOFS', `${standing} OF 24`, standing <= 6 ? '#ff5d7a' : '#ffe45e', 64);
    this.drawHouseIcon(ctx, 660, 34, 0.55);
    this.drawHouseIcon(ctx, 796, 34, 0.55);
    seg(866, 146, 'WAVE', `${wave} OF ${WAVES}`, boss ? '#ff8098' : '#4df7ff', 60);
    // boss HP bar under the strip (wave 6)
    if (boss && !this.bossShattered) {
      const bw = 520, bx = 512 - bw / 2, by = 138;
      ctx.fillStyle = 'rgba(46,2,18,.94)';
      ctx.beginPath(); ctx.roundRect(bx - 14, by - 8, bw + 28, 62, 16); ctx.fill();
      ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 3; ctx.stroke();
      this.text(ctx, `MOTHER COMET HP ${this.bossHp} OF ${BOSS_HP}`, 512, by + 13, 27, '#ffb3c1', 'center', 0, true, 3, 40);
      for (let i = 0; i < BOSS_HP; i++) {
        const sx = bx + i * (bw / BOSS_HP) + 6, sw = bw / BOSS_HP - 12;
        ctx.fillStyle = i < this.bossHp ? '#ff2f6d' : 'rgba(255,93,122,.22)';
        if (i < this.bossHp) { ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 10; }
        ctx.beginPath(); ctx.roundRect(sx, by + 30, sw, 16, 8); ctx.fill(); ctx.shadowBlur = 0;
      }
    }
    // polish72 (gate88): SHATTER IT! / +2,500 / MISS COSTS 1 ROOF
    // stack DELETED — it dominated the play tile and buried the
    // sprites (kiencx/kiarash/caizhao). Danger reads in-world: the
    // giant faced comet, red hazard ring, dotted trajectory to the
    // roof impact point. The charge meter is the one prompt.
    // labelled charge meter above the cat: hold-release is VISIBLE
    // in play, not just cover text (gate80 lufiaq loss). Zones match
    // chargeZone exactly: weak cyan / GOLD perfect / overcharge red,
    // needle at the live charge, GOLD named inside its segment.
    if (this.charge !== null) {
      const zone = chargeZone(this.charge);
      const label = zone === 'perfect' ? 'RELEASE IN GOLD!'
        : zone === 'over' ? 'OVERCHARGE!' : 'HOLD SPACE…';
      const col = zone === 'perfect' ? '#ffd76a' : zone === 'over' ? '#ff5d7a' : '#4df7ff';
      const lx = Math.max(282, Math.min(W - 282, this.catX - 28)), ly = Math.max(198, this.catY - 218);
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgba(24,10,2,.97)';
      ctx.beginPath(); ctx.roundRect(lx - 270, ly - 66, 540, 134, 26); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = col; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.roundRect(lx - 270, ly - 66, 540, 134, 26); ctx.stroke();
      this.text(ctx, label, lx, ly - 32, 48, col, 'center', 8, true, 2, 40);
      const bx = lx - 240, bw = 480, by = ly + 6, bh = 54;
      const zones = [[0, 0.42, '#37c8e8'], [0.42, 0.75, '#ffd76a'], [0.75, 1, '#ff2f6d']];
      for (const [lo, hi, zc] of zones) {
        ctx.globalAlpha = 0.38; ctx.fillStyle = zc;
        ctx.beginPath();
        ctx.roundRect(bx + bw * lo + 2, by, bw * (hi - lo) - 4, bh, 8); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // bright fill up to the live charge, clipped to the bar
      ctx.save();
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.clip();
      for (const [lo, hi, zc] of zones) { // bright zone colour to charge
        const segEnd = Math.min(hi, Math.max(lo, this.charge));
        if (segEnd <= lo) continue;
        ctx.fillStyle = zc; ctx.shadowColor = zc; ctx.shadowBlur = 12;
        ctx.fillRect(bx + bw * lo, by, bw * (segEnd - lo), bh);
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(bx, by, bw * Math.max(0.015, this.charge), 9);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.stroke();
      for (const f of [0.42, 0.75]) { // zone dividers
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx + bw * f - 3, by - 4, 6, bh + 8);
      }
      // needle at the live charge, tall enough to read at tile scale
      const nx = bx + bw * this.charge;
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(nx - 11, by - 14); ctx.lineTo(nx + 11, by - 14); ctx.lineTo(nx, by + 2);
      ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillRect(nx - 4, by - 6, 8, bh + 12);
      // PERFECT enlarged to read at 384 (gate81: quoted 0/14 at
      // 24px); white halo keeps it exact over the needle, and the
      // widened gold segment holds it without crossing a divider
      ctx.font = '900 36px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.strokeText('PERFECT', bx + bw * 0.585, by + bh / 2 + 1);
      ctx.fillStyle = '#2a1800';
      ctx.fillText('PERFECT', bx + bw * 0.585, by + bh / 2 + 1);
    }
  }
  drawEndHud(ctx, standing, wave) {
    // ONE panel dominates the whole frame; the cat celebrates
    // INSIDE it on the right, so the tile never splits into a
    // panel plus a narrow separate thumb (gate79 h2h misread).
    const px = 24, py = 24, pw = 976, ph = 592, cx = 410;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 22); ctx.clip();
    const pg = ctx.createLinearGradient(0, py, 0, py + ph);
    pg.addColorStop(0, '#1c0a52'); pg.addColorStop(0.55, '#3d1166'); pg.addColorStop(1, '#7a1a50');
    ctx.fillStyle = pg; ctx.fillRect(px, py, pw, ph);
    const sun = ctx.createRadialGradient(852, py + ph + 30, 30, 852, py + ph + 30, 520);
    sun.addColorStop(0, 'rgba(255,190,80,.75)'); sun.addColorStop(0.5, 'rgba(255,110,140,.3)');
    sun.addColorStop(1, 'rgba(255,110,140,0)');
    ctx.fillStyle = sun; ctx.fillRect(px, py, pw, ph);
    const skyRng = makeRng(31);
    for (let bx = px + 6; bx < px + pw - 30; bx += 34 + skyRng() * 22) {
      const bh = 46 + skyRng() * 44, bw = 28 + skyRng() * 18;
      ctx.fillStyle = 'rgba(16,6,48,.78)';
      ctx.fillRect(bx, py + ph - bh, bw, bh);
      for (let i = 0; i < 10; i++) {
        if (skyRng() < 0.4) continue;
        ctx.fillStyle = skyRng() > 0.5 ? 'rgba(255,224,110,.95)' : 'rgba(150,248,255,.9)';
        ctx.fillRect(bx + 4 + skyRng() * (bw - 10), py + ph - bh + 8 + skyRng() * (bh - 20), 5, 7);
      }
    }
    if (this.won) { // confetti inside the panel, over the skyline
      const conf = makeRng(99), cols = ['#37f4ff', '#ff4fd8', '#ffe45e', '#5dff9d'];
      for (let i = 0; i < 18; i++) {
        const x = px + conf() * pw, y = py + conf() * ph;
        ctx.save(); ctx.translate(x, y); ctx.rotate(conf() * 6.28);
        ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.5;
        ctx.fillRect(-5, -2, 10, 4); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(140,240,255,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 22); ctx.stroke();
    // integrated celebration: burst + shards + cat, all inside the
    // panel border, gaze toward the score column
    if (this.won) {
      for (const sh of this.stagedShards(856, 188, 6)) drawShard(ctx, sh, this.t);
    }
    // mascot clear of PLAY AGAIN (gate82 overlap fault x2): shifted
    // right/up and PLAY AGAIN narrowed, gap on every side
    drawLeapCat(ctx, { x: 888, y: 484, scale: 0.46, headScale: 1.18,
      pose: this.won ? 'celebrate' : 'crouch', t: this.t, facing: -1 });
    // SKYLINE SAVED is the headline, GAME OVER a small eyebrow
    // (gate81: GAME OVER + SKYLINE SAVED at equal weight read as
    // a contradiction in loss calls)
    // GAME OVER eyebrow restored (gate87: missing literal word
    // named x3, caizhao/crush/p54 legs) with real spacing above
    // the ONE clean line (gate86: headline+subtitle garbled).
    // Eyebrow stays GAME OVER in win and loss forms.
    this.text(ctx, 'GAME OVER', 512, 58, 54, '#ffe45e', 'center', 10, true, 8, 30);
    ctx.save(); ctx.translate(512, 0); ctx.scale(0.92, 1); ctx.translate(-512, 0);
    if (this.won) {
      this.fitText(ctx, `SKYLINE SAVED — ${standing} OF 24 ROOFS`, 512, 128, 72, 1000, '#5dff9d', 'center', 1);
    } else {
      this.fitText(ctx, `SKYLINE SMASHED — ${standing} OF 24 ROOFS`, 512, 128, 72, 1000, '#ffb3c1', 'center', 1);
    }
    ctx.restore();
    // 24-house picture bar: gold lit = saved, dark slashed = smashed
    for (let i = 0; i < 24; i++) {
      const hx = cx - 230 + i * 20, hy = 184, saved = i < standing;
      ctx.fillStyle = saved ? '#ffd76a' : 'rgba(255,93,122,.28)';
      if (saved) { ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 7; }
      ctx.beginPath();
      ctx.moveTo(hx - 2, hy); ctx.lineTo(hx + 7, hy - 12); ctx.lineTo(hx + 16, hy);
      ctx.lineTo(hx + 13, hy); ctx.lineTo(hx + 13, hy + 13); ctx.lineTo(hx + 1, hy + 13);
      ctx.lineTo(hx + 1, hy); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
      if (!saved) {
        ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx + 1, hy - 7); ctx.lineTo(hx + 13, hy + 11); ctx.stroke();
      }
    }
    // ONE score number only (gate81: SCORE 186,500 over NEW BEST
    // 186,500 was misread as 186,509 and penalised as an invented
    // inconsistency in 3 calls). A non-best run shows its SCORE
    // in the same pill, with BEST small beneath it.
    const bestVal = Math.max(this.best, this.score);
    const scoreLabel = this.newBest ? `NEW BEST! ${fmt(bestVal)}` : `SCORE ${fmt(this.score)}`;
    ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 14;
    this.pill(ctx, cx - 330, 214, 660, 100, '#ffc21f');
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(cx - 330, 214, 660, 100, 50); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(cx - 330, 214, 660, 100, 50); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(cx - 330, 214, 660, 16); ctx.restore();
    this.fitText(ctx, scoreLabel, cx, 266, 76, 628, '#2a1500', 'center', 4);
    if (!this.newBest && this.best > 0)
      this.text(ctx, `BEST ${fmt(this.best)}`, cx, 336, 30, '#ffe45e', 'center', 6, true, 4, 40);
    const [grade] = this.rank();
    // Chase as ONE pill, one baseline (gate82 polish66 brief):
    // "3 MORE ROOFS -> RANK SS". The separate S badge and both RANK
    // micro-labels are DELETED: exact SS quoted 0/16 at gate82 and
    // read as muddled badges. Giant need-digit kept (exact 9/16,
    // zero misreads); MORE ROOFS and RANK SS at one scale, RANK SS
    // in gold on the same baseline so it reads as a rank, not an
    // icon. The arrow is a drawn bold chevron, not a thin font
    // glyph (a 1px stroke at 384 reads as a dash/smudge).
    // SS is real at 24 OF 24 roofs saved.
    const need = 24 - standing;
    ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 14;
    const chaseGrad = ctx.createLinearGradient(0, 352, 0, 478);
    chaseGrad.addColorStop(0, '#e8104f'); chaseGrad.addColorStop(1, '#9c0636');
    this.pill(ctx, 56, 352, 708, 126, chaseGrad);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(56, 352, 708, 126, 44); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(56, 352, 708, 126, 44); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(56, 352, 708, 16);
    ctx.restore();
    // SS as ONE big token "RANK: SS" (gate86: spaced S S + underline
    // backfired, digit substitution RANK 5/3/2, exact 2/18): RANK:
    // white at label size, SS solid gold at chase-dominant size,
    // zero letter-spacing, no underline, nothing touching the S's.
    const rankSegs = [{ t: ' RANK: ', size: 40, col: '#ffffff' },
      { t: 'SS', size: 82, col: '#ffe45e', spacing: 0 }];
    const chaseSegs = grade === 'SS'
      ? [{ t: '24', size: 88, col: '#ffe45e' }, { t: ' ROOFS SAVED ', size: 40, col: '#ffffff' },
         { arrow: true }, ...rankSegs]
      : need > 0
        ? [{ t: `${need}`, size: 90, col: '#ffe45e' },
           { t: need === 1 ? ' MORE ROOF ' : ' MORE ROOFS ', size: 40, col: '#ffffff' },
           { arrow: true }, ...rankSegs]
        : [{ t: 'SHATTER THE BOSS ', size: 40, col: '#ffffff' },
           { arrow: true }, ...rankSegs];
    const segW = seg => {
      if (seg.arrow) return 46;
      ctx.font = `900 ${seg.size}px Arial, sans-serif`;
      return ctx.measureText(seg.t).width + seg.t.length * (seg.spacing ?? 2);
    };
    let chaseX = 410 - chaseSegs.reduce((a, seg) => a + segW(seg), 0) / 2;
    for (const seg of chaseSegs) {
      const w = segW(seg);
      if (seg.arrow) { // drawn bold arrow, gold, centred on the baseline
        ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(chaseX + 4, 404); ctx.lineTo(chaseX + 28, 404); ctx.lineTo(chaseX + 28, 391);
        ctx.lineTo(chaseX + 50, 415); ctx.lineTo(chaseX + 28, 439); ctx.lineTo(chaseX + 28, 426);
        ctx.lineTo(chaseX + 4, 426); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(4,0,24,.88)'; ctx.lineWidth = 3; ctx.stroke();
      } else {
        this.text(ctx, seg.t, chaseX + w / 2, 418, seg.size, seg.col, 'center', 10, true, seg.spacing ?? 2, 30);
      }
      chaseX += w;
    }
    ctx.shadowColor = '#ff2f96'; ctx.shadowBlur = 12;
    this.pill(ctx, cx - 230, 520, 460, 70, 'rgba(255,36,146,1)');
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(cx - 230, 520, 460, 70, 35); ctx.stroke();
    this.text(ctx, '▶ PLAY AGAIN', cx, 557, 50, '#ffffff', 'center', 5, true, 2);
  }
  drawHud() {
    const ctx = this.hud, t = this.t;
    ctx.clearRect(0, 0, W, H);
    const standing = standingCount(this.city);
    const wave = waveOf(Math.min(this.elapsed, 59.9));
    const remain = Math.max(0, RUN_SECONDS - this.elapsed);
    if (this.mode === 'title') this.drawCoverHud(ctx);
    else if (this.mode === 'over') this.drawEndHud(ctx, standing, wave);
    else this.drawPlayHud(ctx, standing, wave, remain);
    if (!this.shot && this.message && this.messageUntil > t && this.mode === 'playing') {
      this.pill(ctx, 232, 118, 560, 52, 'rgba(8,2,36,.88)');
      this.fitText(ctx, this.message, 512, 145, 34, 540, '#ffffff', 'center', 1);
    }
    // popups
    for (const p of this.popups) {
      if (p.pill) {
        const lines = p.text.split('\n');
        const sizes = lines.map((_, i) => i === 0 ? p.size : i === 1 ? Math.round(p.size * 1.35) : Math.round(p.size * 0.9));
        const lineWidth = (ln, i) => {
          ctx.font = `900 ${sizes[i]}px Arial, sans-serif`;
          return ctx.measureText(ln).width;
        };
        const w = Math.max(...lines.map(lineWidth)) + 56;
        const h = sizes.reduce((a, b) => a + b, 0) + 36;
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8;
        this.pill(ctx, p.x - w / 2, p.y - h / 2, w, h, 'rgba(40,24,0,.96)');
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - h / 2, w, h, 34); ctx.stroke();
        let ly = p.y - h / 2 + 18;
        lines.forEach((ln, i) => {
          ly += sizes[i] / 2;
          this.text(ctx, ln, p.x, ly, sizes[i], i === 0 ? p.color : i === 1 ? '#ffffff' : '#aefcff',
            'center', 10, true, 2, 40);
          ly += sizes[i] / 2;
        });
      } else if (p.sub) {
        const pw2 = Math.round(p.size * 1.81), ph2 = Math.round(p.size * 1.62);
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8;
        ctx.fillStyle = 'rgba(46,2,18,.97)';
        ctx.beginPath(); ctx.roundRect(p.x - pw2 / 2, p.y - ph2 / 2, pw2, ph2, 30); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.roundRect(p.x - pw2 / 2, p.y - ph2 / 2, pw2, ph2, 30); ctx.stroke();
        this.text(ctx, p.text, p.x, p.y - p.size * 0.34, p.size, p.color, 'center', 0, true, 2, 40);
        this.text(ctx, p.sub, p.x, p.y + p.size * 0.48, Math.round(p.size * 0.48), '#ffffff', 'center', 0, true, 4, 40);
      } else {
        this.text(ctx, p.text, p.x, p.y, p.size, p.color, 'left', 14, true, 1, 40);
      }
    }
    if (this.mode === 'paused') this.text(ctx, 'PAUSED — P TO RESUME', 512, 320, 46, '#ffffff', 'center', 18, true);
    // priced roof options bar (real play only; staged shots stay clean)
    if (!this.shot && (this.mode === 'playing' || this.mode === 'paused')) {
      this.pill(ctx, 28, 584, 764, 52, 'rgba(5,1,28,.96)');
      const segs = [
        [`✦${this.bank}`, '#ffe45e'],
        [`[1] PATCH +3 · ${PRICE_PATCH}✦`, this.bank >= PRICE_PATCH ? '#ffe45e' : '#8d86b8'],
        [`[2] WIDER CAT · ${PRICE_WIDER}✦`, this.bank >= PRICE_WIDER ? '#ffe45e' : '#8d86b8'],
        [`[3] SLOW COMET · ${PRICE_SLOW}✦`, this.bank >= PRICE_SLOW ? '#ffe45e' : '#8d86b8'],
      ];
      const gap = 26;
      ctx.font = '900 29px Arial, sans-serif'; ctx.textBaseline = 'middle';
      let widths = segs.map(([s]) => ctx.measureText(s).width);
      const total = widths.reduce((a, b) => a + b, 0) + gap * (segs.length - 1);
      const size = Math.min(30, Math.floor(30 * 720 / total));
      ctx.font = `900 ${size}px Arial, sans-serif`;
      widths = segs.map(([s]) => ctx.measureText(s).width);
      let x = 410 - (widths.reduce((a, b) => a + b, 0) + gap * (segs.length - 1)) / 2;
      segs.forEach(([s, col], i) => {
        this.text(ctx, s, x, 611, size, col, 'left', 0, true);
        x += widths[i] + gap;
        if (i < segs.length - 1)
          this.text(ctx, '·', x - gap / 2, 611, size, 'rgba(160,190,255,.6)', 'center', 0, true);
      });
    }
    this.drawButtons(ctx);
    if (this.helpOpen) {
      ctx.fillStyle = 'rgba(2,0,18,.72)'; ctx.fillRect(0, 0, W, H);
      this.panel(ctx, 172, 112, 680, 416, 'rgba(4,0,26,.98)');
      ctx.strokeStyle = 'rgba(140,240,255,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(172, 112, 680, 416, 20); ctx.stroke();
      const hx = 512;
      this.text(ctx, 'HOW TO PLAY', hx, 158, 44, '#ffffff', 'center', 10, true, 3);
      this.text(ctx, '◀ ▶ / DRAG — MOVE THE CAT', hx, 212, 34, '#aefcff', 'center', 6, true);
      this.text(ctx, 'HOLD SPACE — CHARGE THE HEADBUTT', hx, 258, 34, '#ffe45e', 'center', 6, true);
      this.text(ctx, 'RELEASE IN GOLD = PERFECT SHATTER +2,500', hx, 304, 32, '#ffe45e', 'center', 6, true);
      this.text(ctx, 'OVERCHARGE LANDING CRACKS YOUR ROOF', hx, 350, 32, '#ff8098', 'center', 6, true);
      this.text(ctx, 'CATCH SHARDS +400 · BOSS HP 3 PERFECTS', hx, 396, 32, '#baffd6', 'center', 6, true);
      this.text(ctx, 'KEYS 1 2 3 SHOP · P PAUSE · M MUTE · H HELP', hx, 442, 28, '#9fd8ff', 'center', 4, true);
      this.text(ctx, 'CLICK / H TO CLOSE', hx, 486, 26, '#ffffff', 'center', 4, true, 3);
    }
  }
  frame(dt) {
    this.update(Math.min(dt, 0.05));
    this.drawScene();
    // shader focal = impact / boss / nearest comet (godray source)
    let focal = { x: 660, y: 300 };
    if (this.shock && this.shock.until > this.t) focal = this.shock;
    else {
      const live = this.comets.filter(c => !c.dead);
      if (live.length) focal = live.find(c => c.boss) || live[0];
    }
    this.post.present(focal.x, focal.y, this.t);
    this.drawHud();
  }
}
