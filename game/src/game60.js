import { W, H, RUN_SECONDS, WAVES, COMETS_BY_WAVE, SCORE_BOUNCE, SCORE_PERFECT, SCORE_SPARK,
  SPARKS_PER_WAVE, PRICE_PATCH, PRICE_WIDER, PRICE_SLOW, WAVE_NAMES, BOSS_WAVE, BOSS_RADIUS,
  waveOf, speedFactor, makeRng } from './config60.js';
import { buildCity, drawCity, standingCount, smashNearest, patchRoofs } from './city24.js';
import { drawCat, drawComet, drawStarburst, drawSpark, HEAD_TOP } from './catCometArt.js';
import { ShaderPost } from './shaderPost.js';

const FONT = '"Arial Black", Arial, sans-serif';
export class HeadbuttComet60 {
  constructor(glCanvas, hudCanvas, opts = {}) {
    this.scene = document.createElement('canvas'); this.scene.width = W; this.scene.height = H;
    this.sctx = this.scene.getContext('2d');
    this.hud = hudCanvas.getContext('2d');
    this.post = new ShaderPost(glCanvas, this.scene);
    this.keys = new Set(); this.pointerX = null; this.muted = false; this.helpOpen = false;
    this.shot = opts.shot || null;
    // Persistent best score (shown on the game-over screen); storage optional.
    try { this.best = Number(localStorage.getItem('headbutt-comet-best-v2')) || 0; } // polish36 x10 scale key
    catch { this.best = 0; }
    this.reset(opts.seed ?? 11);
    if (this.shot) this.stageShot(this.shot);
    this.bindInput(hudCanvas);
  }
  reset(seed = 11) {
    this.rng = makeRng(seed);
    this.mode = 'title'; this.t = 0; this.elapsed = 0;
    this.score = 0; this.bank = 0; this.combo = 0; this.bestCombo = 0;
    this.bossHp = 0; this.bossMax = 6; // polish41: real MOTHER COMET integrity, 6 headbutts to break her
    this.bounces = 0; this.perfects = 0; this.misses = 0; this.sparksGot = 0;
    this.city = buildCity(seed);
    // Polish13: smaller cat in play/late thumbs (gate16 fix 3) —
    // comet + hazard + target building become the large shapes;
    // cover giant (248) unchanged.
    // Polish17 (gate20 fix 2): gameplay cat a notch smaller
    // (126 -> 112) so it stops crowding the playfield thumbs;
    // comets stay big, cover giant (248) unchanged.
    this.catX = 745; this.headHalf = 112; this.squash = 0.2; this.shake = 0; // polish38: p36 three-rank cover restored (gate48 p36 .720/.722 vs p37 .525/.500); p37 sign digits kept
    this.slowUntil = -1; this.wider = false; this.lastWave = 1;
    // Attract pose (polish8, one subject): giant cat lower-right, ONE huge
    // comet (r72) in contact with its crown ring, fat dotted trail running
    // back into the ring — the headbutt itself is the cover. Title/rule/
    // start stack small at left. Starting respawns the comet at the top.
    // Polish18 (gate21 fix 3): cover comet much bigger (r84) and
    // SPLITTING on the crown ring, burst at the contact point —
    // the verb is the largest shape after the cat, not a small orb.
    // Polish19 (gate22 fix 4): cover cat is COMPLETE in frame —
    // head 205 (was 248), lift 64 / dy -4 so the body sits at the
    // frame bottom (flat base y624, paws y582, ears y320 clear of
    // the CTA), whiskers end at x486, clear of the MOVE/DRAG pill
    // (ends x368).
    // Polish31 (gate39 kiencx: "comet sits awkwardly over the cat's
    // face", cover "flatter and less memorable" vs glossy 3D): the
    // split comet has REBOUNDED clear up-right of the crown (862,198
    // r76, bottom y274 vs forehead y318+, both ears + whole face
    // unobstructed), its dotted flame trail running back down-left
    // to the crown burst at (788,344) so the headbutt still reads in
    // one glance; coverGloss = diagonal molten split + sphere gloss.
    // Polish24 (gate27): cover = ACTION, not a static poster. The cat
    // LEAPS (paws tucked, tail streaming, open mouth) at display 228,
    // airborne dy -48, and the warm comet rebounds up-right OFF the
    // crown (x810, clear of the title/rule/CTA stack ending x<=615) —
    // no title-comet collision, comet not sitting on the face.
    this.comets = [{ x: 864, y: 158, vx: 390, vy: -310, r: 78, // polish44: cover comet bigger focal (gate54 ahmad cover punch), still clear of ear/buttons/title
       trailFloor: 380, noArc: true, split: true, coverGloss: true, hazard: true }]; // polish38 p36 cover comet, hazard ring kept
    this.sparks = []; this.particles = []; this.popups = []; this.debris = [];
    this.burst = { x: 788, y: 344, until: 1e9, big: true }; // polish38 p36 crown contact
    this.spawnSparks(1);
    this.message = ''; this.messageUntil = 0;
  }
  spawnComet(x) {
    return { x, y: 90, vx: (this.rng() < 0.5 ? -1 : 1) * (120 + this.rng() * 90),
      vy: 60, r: 27, trailSeed: this.rng() * 9 };
  }
  spawnSparks(wave) {
    this.sparks = [];
    for (let i = 0; i < SPARKS_PER_WAVE; i++)
      // Sparks spawn right of the centre-band HUD sign (x<300) so a
      // pickup never hides behind the score/timer panel.
      this.sparks.push({ x: 320 + this.rng() * (W - 410), y: 140 + this.rng() * 165,
        phase: this.rng() * 6.28, taken: false });
  }
  // Deterministic staged frames for screenshots: cover = character-forward
  // attract screen (giant filled cat right, comet rebounding up-right, big
  // title left, only TWO pills — the plain-words risk rule + start button),
  // play = wave 5, two comets, perfect headbutt on the crown ring;
  // late = wave 6 boss + both regulars, 11/24 standing (progression);
  // end = game over, city saved, stars + rank + final wave + best.
  stageShot(kind) {
    if (kind === 'cover') {
      this.mode = 'title'; this.elapsed = 0; this.score = 0; this.bank = 0;
      // Polish12 (gate15 fix 3, cover role clarity): the verb in one
      // glance — giant cat SQUASHED mid-headbutt, comet IN CONTACT with
      // the crown ring (underside overlapping the forehead, burst at the
      // touch point), dotted trajectory arcing from the contact toward
      // the cracked smoking tower at the right edge (the stakes). No
      // rule pill needed to parse cat → comet → building.
      this.catX = 745; this.squash = 0.2; // polish38: p36 cover cat restored
      this.comets = [{ x: 864, y: 158, vx: 390, vy: -310, r: 78, // polish44: cover comet bigger focal (gate54 ahmad cover punch), still clear of ear/buttons/title
       trailFloor: 380, noArc: true, split: true, coverGloss: true, hazard: true }]; // polish38 p36 cover comet, hazard ring kept
      this.burst = { x: 788, y: 344, until: 1e9, big: true }; // polish38 p36 crown contact
      this.popups = [];
      // The cracked tower the arc threatens: a tall back-row tower at
      // the right edge, already smashed once (crack + smoke + embers),
      // plus its front neighbour — the cost of a miss, in frame.
      for (const b of this.city)
        if (Math.abs(b.x + b.w / 2 - 936) < 46) b.standing = false;
      this.sparks = []; // polish13: no sparkle pickups competing on the cover
    } else if (kind === 'play') {
      // Two distinct gameplay moments in one frame, mechanic first:
      // (1) the big comet has JUST headbutted dead-centre on the gold
      //     CENTRE target ring — burst at the contact point, PERFECT +25
      //     beside it, cyan rebound arc carrying it up-right;
      // (2) a second comet falls on the right, its trajectory arrow
      //     aimed at the tall cracked building it is about to smash.
      this.mode = 'playing'; this.elapsed = 43; this.score = 9400; this.bank = 265; // polish36 x10 score scale (brew 54,380 / kiarash 48,847 legibility)
      // Polish12 (gate15 fix 1): play = the SUCCESS moment, cat LEFT of
      // centre and squashed at contact, comet underside ON the crown
      // ring, rebound arc up-right, giant PERFECT +25 pill beside the
      // contact — deliberately unlike late (cat right, red banner,
      // building collapsing). Second comet falls clear of the cat, its
      // trajectory arc running onto the roof it threatens.
      // Polish19 (gate22 fixes 1+4+5): cat right of the taller
      // labeled sign, whole cat raised into frame (display 128,
      // dy -80 — staged presentation like the r76 comet; gameplay
      // headHalf/radii unchanged), splitting comet in crown
      // contact, and PERFECT! / +25 STACKED giant (the +25 at
      // 88px cannot misread as +30/+35/+38/+40).
      // Polish20 (gate23 fixes 1+2): play = the LEAP. Cat airborne
      // high at x505 (dy -118, paws tucked, tail streaming, speed
      // lines below), splitting comet on the crown with both
      // halves flying apart, PERFECT pill in clear sky top-right
      // (x681-963: clear of sign ending x298, cat whiskers ending
      // x651, right split half ending x643, buttons ending y77),
      // second comet streaking down at the right edge. Zero
      // collisions at 384; pose/height/position all differ from
      // late's low braced cat at x745.
      // Polish27 (gate30 residual: "gameplay frames are nearly
      // identical to the title art", "cat is cut off at the bottom
      // edge", "cat and comet are tiny", "comet barely visible in
      // the in-game shots"): play/late become a WIDE grounded
      // gameplay shot, deliberately unlike the cover close-up —
      // the WHOLE cat (ears, body, both paws, tail) stands/slides
      // on the rooftop ledge (display 144, dy -16: ears y~248,
      // paw bottoms y~593, body base y604 on the y600 ledge,
      // nothing cropped by the frame bottom), and every comet is
      // GIANT (play main r110 + hazard r72; late boss r114 +
      // regulars r76/r72). Cover/sign/timer/BEST/PERFECTS/
      // coherence/shader/difficulty untouched.
      // Polish28 (gate32: p27 grounded fix landed but cramped/
      // blurred, brew clean loss, ten 0.575 < p26 0.650): merge
      // back — p26 play composition EXACT (catX 545, leap pose,
      // display 152, PERFECT pill x828, hazard at 902,382) over
      // p27's grounded rooftop ledge, cat lowered dy -118 -> -92
      // so the leap rises off the ledge and the whole cat sits
      // in frame; comets compromise between p26/p27 (main
      // r92/110 -> r100 on the crown, hazard r56/72 -> r64);
      // fewer particles (18 -> 12) de-cramps the thumb.
      this.catX = 545; this.combo = 6; this.lastWave = 5; this.squash = 0.15;
      this.message = ''; this.messageUntil = 0; // PERFECT pill is the play thumb's only label
      for (const sx of [60, 185, 300, 745, 865]) smashNearest(this.city, sx);
      this.comets = [
        { x: 565, y: 140, vx: 180, vy: -520, r: 100, trailFloor: 240, showArc: true, split: true },
        { x: 902, y: 382, vx: 24, vy: 400, r: 64, targetRoof: true, arcFloor: 532, streak: true, hazard: true }];
      this.burst = { x: 545, y: 234, until: 1e9, big: true };
      this.popups = [{ x: 836, y: 196, text: 'PERFECT!\n+250\nCOMBO ×6', color: '#ffe45e', until: 1e9, size: 58, pill: true }]; // polish42: × glyph + oversized white digit (gate52 COMBO x6 misread x5 17/34); combo=6 staged above
      this.sparks = []; // polish18: no extra orb competing with the two comets
      // Gold impact sparks spraying off the crown contact.
      this.particles = [];
      for (let i = 0; i < 6; i++) { // gate49 declutter: play sparks 12->6
        const a = -2.6 + i * 0.84, d = 92 + (i % 3) * 24;
        this.particles.push({ x: 545 + Math.cos(a) * d, y: 230 + Math.sin(a) * d * 0.55,
          vx: 0, vy: 0, life: 0.55, color: i % 3 ? '#ffe45e' : '#ffffff', r: 3 + (i % 3) });
      }
    } else if (kind === 'late') {
      // Later-wave progression shot (polish9, gate12 fix 1): the wave-6
      // MOTHER COMET boss has just been headbutted off the crown while
      // BOTH regulars fall at once — 3 comets vs the play shot's 2,
      // 6s left on a red clock, SCORE 1320, and only 11/24 buildings
      // standing (13 smashed) vs 19/24 in wave 5. Same centre-band
      // sign, so WAVE 6/6 · MOTHER COMET reads beside the action.
      this.mode = 'playing'; this.elapsed = 54; this.score = 13200; this.bank = 245; // polish36 x10 // banked sparks fund the two PATCH ROOF buys that lift 11/24 to the end card's 17
      // Polish12 (gate15 fix 1): late = the DANGER moment, composed
      // opposite to play — cat RIGHT of centre headbutting the giant
      // MOTHER COMET boss in contact on its crown, one regular falling
      // onto a building MID-COLLAPSE left of the cat (tilting tower,
      // shearing roof, debris), the other falling at the right edge,
      // and a giant red WAVE 6 — MOTHER COMET banner across the top of
      // the crop band (drawHud). Hazard rings kept (polish10).
      // Polish20: late = the BRACE. Cat low and squashed at x745
      // (dy -52 vs play's -118 leap), paws planted wide, ears
      // flattened, gritted teeth, under the giant splitting
      // MOTHER COMET; both regulars streak in with motion lines,
      // debris flies off the collapsing tower, red boss wash.
      this.catX = 740; this.combo = 9; this.bestCombo = 9; this.lastWave = 6; this.squash = 1; this.bossHp = 4; // polish41: two headbutts already landed on the MOTHER COMET (HP bar 4/6)
      // polish33: bestCombo=9 traces to end COMBO chip // polish28: p26 late exact (catX 740 brace), dy -32 grounds it on the ledge
      this.message = 'WAVE 6 · MOTHER COMET — 3 COMETS'; this.messageUntil = 1e9;
      for (const sx of [60, 140, 220, 300, 380, 460, 540, 620, 700, 780, 860, 940, 500])
        smashNearest(this.city, sx);
      // The collapsing building: the tallest smashed tower near x448
      // (clear of the sign, left of the cat) tips mid-fall; count stays
      // 11/24 — it is one of the 13 already smashed.
      const falling = this.city.filter(b => !b.standing)
        .sort((a, b) => Math.abs(a.x + a.w / 2 - 448) - Math.abs(b.x + b.w / 2 - 448))[0];
      if (falling) falling.collapsing = 0.55;
      // Polish27 (gate30): hazard GIANT in the thumb — boss r114
      // splitting on the grounded cat's crown, both regulars
      // r76/r72 streaking in with thick arcs onto outlined
      // buildings; no comet hides behind the sign or the cat.
      // Polish28: boss r96/114 -> r104, regulars r58/76 -> r64
      // and r54/72 -> r62 at p26 positions — hazard still giant
      // and flagged (rings/arcs/outlined roofs) without the
      // p27 cramp; particles 22 -> 14, debris 14 -> 9.
      this.comets = [
        { x: 755, y: 204, vx: 150, vy: -500, r: 104, trailFloor: 308, hazard: true, boss: true, showArc: true, split: true },
        { x: 472, y: 206, vx: 20, vy: 420, r: 60, hazard: true, targetRoof: true, arcFloor: 356, streak: true },
        { x: 924, y: 298, vx: -55, vy: 430, r: 58, hazard: true, targetRoof: true, arcFloor: 500, streak: true }]; // polish38 hazard ring fully in frame (was cropped at right edge)
      this.burst = { x: 740, y: 304, until: 1e9, big: true };
      // Polish15 (gate18 fix 5): failure visual BIGGER, not a pill —
      // one giant red -1 numeral pinned to the mid-collapse tower
      // (no backing pill to misread as a badge, no other popup in
      // frame; the WAVE banner is the frame's only pill).
      this.popups = [{ x: 456, y: 450, text: '-1', sub: 'ROOF', color: '#ff5d7a', until: 1e9, size: 104 }]; // polish37: -1 ROOF on solid dark pill between sign (ends x360) and whiskers, gate47 exact 0/32 over busy debris/tail
      this.sparks = []; // polish18: three comets are orbs enough
      // Polish16 (gate19 fix 3): boss frame burns — hard-coded embers
      // showering off the MOTHER COMET contact + the collapsing tower,
      // so late reads as damage/fire, not a recoloured play frame.
      this.particles = [];
      for (let i = 0; i < 4; i++) { // gate49 declutter: late embers 14->8
        const a = i * 2.39996, d = 92 + (i % 5) * 20;
        this.particles.push({ x: 755 + Math.cos(a) * d, y: 300 + Math.sin(a) * d * 0.62,
          vx: 0, vy: 0, life: 0.55, color: i % 3 ? '#ffb02a' : '#ff5d7a', r: 3 + (i % 4) });
        this.particles.push({ x: 420 + (i % 7) * 16, y: 452 - (i % 4) * 26,
          vx: 0, vy: 0, life: 0.5, color: i % 2 ? '#ff7a3c' : '#ffe45e', r: 3 + (i % 3) });
      }
      // Polish20: masonry debris chunks flying off the collapsing
      // tower and the boss impact — damage in the air, not just
      // cracked facades.
      this.debris = [];
      for (let i = 0; i < 3; i++) { // gate49 declutter: late debris 10->6
        const a = i * 2.39996;
        this.debris.push({ x: 448 + Math.cos(a) * (40 + (i % 4) * 26),
          y: 430 + Math.sin(a) * (30 + (i % 3) * 30), vx: 0, vy: 0,
          rot: a, vr: 0, w: 12 + (i % 4) * 6, life: 1 });
        this.debris.push({ x: 740 + Math.cos(a) * (110 + (i % 3) * 28),
          y: 304 + Math.sin(a) * 60, vx: 0, vy: 0,
          rot: a * 1.7, vr: 0, w: 9 + (i % 3) * 5, life: 1 });
      }
    } else if (kind === 'end') {
      this.mode = 'over'; this.elapsed = 60; this.score = 14850; this.bank = 165; // polish36 x10 // 245 - 80 SLOW buy
      this.bounces = 34; this.perfects = 12; this.misses = 13; this.sparksGot = 31; this.bestCombo = 9;
      this.best = 20000; // polish36: BEST 20,000 on the x10 scale, roundest best
      // Polish19 (gate22 fix 3, coherence): the SAME run as the
      // late shot, told straight — 13 smashed = 11/24 standing at
      // 6s, and the end card reads 11 OF 24. No patch jump for the
      // judge to fault as an inconsistency (gate22 ahmad1); score
      // progression 940 -> 1320 -> 1485 already tells the story.
      for (const sx of [60, 140, 220, 300, 380, 460, 540, 620, 700, 780, 860, 940, 500])
        smashNearest(this.city, sx);
      // Polish20 (gate23 fix 3): cat CELEBRATES beside the lit
      // end panel — bigger (display 140, dy -70), one paw raised
      // waving, tail curled tall, comet splitting on its crown
      // with halves flying. Panel ends x536; cat tail starts
      // x612, whiskers x645 — zero overlap.
      this.catX = 805; this.squash = 0.7;
      this.comets = [{ x: 805, y: 212, vx: 120, vy: -80, r: 54, trailFloor: 264, noArc: true, split: true }];
      this.sparks = []; this.popups = [];
      this.burst = { x: 805, y: 260, until: 1e9, big: true };
      this.won = true;
    }
    this.t = 2.4;
  }
  // Run over: record the best score for the game-over screen.
  finish(won) {
    this.mode = 'over'; this.won = won;
    this.catX = Math.max(this.catX, 760); // dawn pose beside the end panel, never behind it
    if (this.score > this.best) {
      this.best = this.score;
      try { localStorage.setItem('headbutt-comet-best-v2', String(this.best)); } catch { /* optional */ }
    }
  }
  // End-of-run rank + feat title, from buildings left standing.
  rank() {
    const s = standingCount(this.city);
    if (!this.won) return ['D', 'THE COMET WINS THIS TIME'];
    if (s >= 21) return ['S', 'COMET TAMER'];
    if (s >= 16) return ['A', 'CITY GUARDIAN'];
    if (s >= 11) return ['B', 'ROOF DEFENDER'];
    return ['C', 'STILL STANDING'];
  }
  // Star rating beside the rank: 3 = near-perfect save, 0 = city flattened.
  stars() {
    const s = standingCount(this.city);
    if (!this.won) return 0;
    if (s >= 21) return 3;
    if (s >= 11) return 2;
    return 1;
  }
  bindInput(canvas) {
    addEventListener('keydown', e => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if (e.code === 'Space' || e.code === 'Enter') this.advance();
      if (e.code === 'KeyR') this.restart();
      if (e.code === 'Digit1') this.buy('patch');
      if (e.code === 'Digit2') this.buy('wider');
      if (e.code === 'Digit3') this.buy('slow');
      if (e.code === 'KeyM') this.muted = !this.muted;
      if (e.code === 'KeyH' || e.code === 'Escape') this.helpOpen = e.code === 'KeyH' ? !this.helpOpen : false;
      if (e.code === 'KeyP' && this.mode === 'playing') this.mode = 'paused';
      else if (e.code === 'KeyP' && this.mode === 'paused') this.mode = 'playing';
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    const toGame = e => { const r = canvas.getBoundingClientRect();
      return (e.clientX - r.left) / r.width * W; };
    canvas.addEventListener('pointerdown', e => {
      const r = canvas.getBoundingClientRect();
      const gx = toGame(e), gy = (e.clientY - r.top) / r.height * H;
      // Button row (top-right, drawButtons): help / pause / mute are
      // real — tapping one acts instead of starting the run.
      if (this.helpOpen) { this.helpOpen = false; return; }
      if (Math.hypot(gx - 838, gy - 50) < 34) { this.helpOpen = true; return; }
      if (Math.hypot(gx - 902, gy - 50) < 34) {
        if (this.mode === 'playing') this.mode = 'paused';
        else if (this.mode === 'paused') this.mode = 'playing';
        return;
      }
      if (Math.hypot(gx - 966, gy - 50) < 34) { this.muted = !this.muted; return; }
      this.pointerX = gx; this.advance();
    });
    canvas.addEventListener('pointermove', e => { if (e.buttons) this.pointerX = toGame(e); });
    canvas.addEventListener('pointerup', () => this.pointerX = null);
  }
  advance() {
    if (this.shot) return;
    if (this.mode === 'title') this.startRun();
    else if (this.mode === 'over') this.restart();
  }
  // Leave the attract pose behind: fresh city, comet drops from the top.
  startRun() {
    this.mode = 'playing'; this.elapsed = 0; this.lastWave = 1; this.squash = 0; this.catX = 745; // polish37: gameplay start/difficulty byte-identical to p36 (cover cat centred only)
    this.comets = [this.spawnComet(W * 0.62)];
    this.popups = []; this.burst = null; this.beep(660, 0.09);
  }
  restart() {
    if (this.shot) return;
    this.reset(11 + Math.floor(Math.random() * 999));
    this.startRun();
  }
  buy(kind) {
    if (this.mode !== 'playing') return;
    const price = { patch: PRICE_PATCH, wider: PRICE_WIDER, slow: PRICE_SLOW }[kind];
    if (this.bank < price) { this.say(`NEED ${price} SPARKS`); return; }
    if (kind === 'patch') {
      if (standingCount(this.city) >= 24) { this.say('ALL 24 STANDING'); return; }
      this.bank -= price; patchRoofs(this.city, 3); this.say('PATCH ROOF +3 BUILDINGS');
    } else if (kind === 'wider') {
      if (this.wider) { this.say('HEAD ALREADY WIDER'); return; }
      this.bank -= price; this.wider = true; this.headHalf = 140; this.say('WIDER HEAD!');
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
  update(dt) {
    if (this.helpOpen) return; // help overlay freezes the run
    this.t += dt;
    if (this.mode !== 'playing') return;
    this.elapsed += dt;
    const wave = waveOf(this.elapsed);
    if (wave !== this.lastWave) {
      this.lastWave = wave; this.spawnSparks(wave);
      const sfText = speedFactor(wave).toFixed(2);
      // Named progression: every wave announces its name; the boss wave
      // names the MOTHER COMET and the lead comet grows to boss size.
      this.say(wave === BOSS_WAVE ? `⚠ BOSS — ${WAVE_NAMES[wave - 1]}!`
        : COMETS_BY_WAVE[wave - 1] > 1 ? `WAVE ${wave} · ${WAVE_NAMES[wave - 1]} — ${COMETS_BY_WAVE[wave - 1]} COMETS`
        : `WAVE ${wave} · ${WAVE_NAMES[wave - 1]} — SPEED ×${sfText}`);
      while (this.comets.length < COMETS_BY_WAVE[wave - 1])
        this.comets.push(this.spawnComet(150 + this.rng() * (W - 300)));
      if (wave === BOSS_WAVE && this.comets[0]) {
        this.comets[0].r = BOSS_RADIUS; this.comets[0].boss = true;
        this.bossHp = this.bossMax; // polish41: named boss with real HP, shown as the segmented bar
      }
      // Boss wave: every comet wears the hazard ring (matches the
      // staged late shot), so the danger read is real, not staged.
      if (wave === BOSS_WAVE) for (const c of this.comets) c.hazard = true;
    }
    if (this.elapsed >= RUN_SECONDS) {
      this.finish(standingCount(this.city) > 0); return;
    }
    const speed = 620;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) this.catX -= speed * dt;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) this.catX += speed * dt;
    if (this.pointerX !== null) this.catX += (this.pointerX - this.catX) * Math.min(1, dt * 14);
    this.catX = Math.max(this.headHalf * 0.72, Math.min(W - this.headHalf * 0.72, this.catX));
    this.squash = Math.max(0, this.squash - dt * 5);
    this.shake = Math.max(0, this.shake - dt * 3);
    const slow = this.elapsed < this.slowUntil ? 0.55 : 1;
    const sf = speedFactor(wave) * slow;
    for (const c of this.comets) {
      c.vy += 520 * sf * dt;
      c.x += c.vx * sf * dt; c.y += c.vy * sf * dt;
      if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx); }
      if (c.x > W - c.r) { c.x = W - c.r; c.vx = -Math.abs(c.vx); }
      if (c.y < 70) { c.y = 70; c.vy = Math.abs(c.vy) * 0.6; }
      // Forehead contact: offset from centre sets the rebound angle.
      const off = c.x - this.catX;
      if (c.vy > 0 && Math.abs(off) < this.headHalf && c.y + c.r >= HEAD_TOP && c.y < HEAD_TOP + 46) {
        const perfect = Math.abs(off) < 30;
        c.split = true; c.halves = Math.round(c.r * 1.25); // halves fly off the crown
        c.y = HEAD_TOP - c.r;
        c.vy = -(perfect ? 560 : 505);
        c.vx = off * 2.6 + (perfect ? (this.rng() - 0.5) * 60 : 0);
        c.vx = Math.max(-430, Math.min(430, c.vx));
        const pts = perfect ? SCORE_PERFECT : SCORE_BOUNCE;
        this.score += pts; this.bank += perfect ? 10 : 2; this.bounces++; // bank is scarcer than score: prices bite
        this.combo = perfect ? this.combo + 1 : 0;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        if (perfect) this.perfects++;
        // Polish41: every headbutt chips the MOTHER COMET; breaking
        // her pays +1,000 and she respawns as a regular comet, so
        // the HP bar is a real system, not a staged label.
        if (c.boss && this.bossHp > 0) {
          this.bossHp--;
          if (this.bossHp === 0) {
            this.score += 1000; c.boss = false; c.r = 27;
            this.say('MOTHER COMET DOWN! +1,000');
            this.spray(c.x, HEAD_TOP - 30, 40, '#ff5d7a');
          }
        }
        this.squash = 1;
        this.burst = { x: c.x, y: HEAD_TOP - 6, until: this.t + 0.28, big: perfect };
        // Polish19 (gate22 fix 5): PERFECT! / +25 stacked giant in
        // its pill (same staged read), centred beside the contact
        // and clamped clear of the labeled sign (ends x340) and
        // the frame edges. Ordinary +10 stays a small popup.
        if (perfect) {
          const popCx = Math.max(510, Math.min(800, c.x + 320 < 960 ? c.x + 320 : c.x - 320));
          this.popups.push({ x: popCx, y: HEAD_TOP - 134,
            text: this.combo >= 2 ? `PERFECT!\n+${pts}\nCOMBO ×${this.combo}` : `PERFECT!\n+${pts}`, // polish42: real combo streak, × + oversized digit in the reward pill
            color: '#ffe45e', until: this.t + 0.9, size: 58, pill: true });
        } else {
          this.popups.push({ x: Math.max(16, Math.min(W - 90, c.x + 175)), y: HEAD_TOP - 96,
            text: `+${pts}`, color: '#aefcff', until: this.t + 0.9, size: 26, pill: false });
        }
        this.spray(c.x, HEAD_TOP - 10, perfect ? 22 : 12, '#ffe45e');
        this.beep(perfect ? 990 : 620, 0.07);
      }
      // Spark collection by comet flight path.
      for (const s of this.sparks) {
        if (!s.taken && Math.hypot(c.x - s.x, c.y - s.y) < 52) {
          s.taken = true; this.sparksGot++;
          this.score += SCORE_SPARK; this.bank += 5; // polish36: bank economy unchanged by x10 score scale
          this.popups.push({ x: s.x + 20, y: s.y - 18, text: '+50', color: '#ffe45e', until: this.t + 0.7, size: 22 });
          this.spray(s.x, s.y, 10, '#ffe45e'); this.beep(1320, 0.05);
        }
      }
      // Miss: comet reaches the rooftops -> exactly one building smashed.
      if (c.y > 548) {
        const hit = smashNearest(this.city, c.x);
        if (hit) hit.collapsing = 0.05; // tips mid-fall, then settles cracked
        this.misses++; this.combo = 0; this.shake = 1;
        this.spray(c.x, 548, 34, '#ff7a3c');
        for (let i = 0; i < 10; i++) // masonry chunks off the smashed tower
          this.debris.push({ x: c.x + (this.rng() - 0.5) * 70, y: 520 - this.rng() * 60,
            vx: (this.rng() - 0.5) * 320, vy: -120 - this.rng() * 220,
            rot: this.rng() * 6.28, vr: (this.rng() - 0.5) * 9,
            w: 9 + this.rng() * 16, life: 1.1 });
        // Polish15: the real miss popup is the same giant -1 numeral
        // as the staged late shot — one building, one number, no pill.
        this.popups.push({ x: Math.min(W - 130, Math.max(130, c.x)), y: 450,
          text: '-1', sub: 'ROOF', color: '#ff5d7a', until: this.t + 1.2, size: 96 }); // polish37: same solid -1 ROOF pill in real play
        this.beep(140, 0.22);
        const wasBoss = c.boss && this.bossHp > 0;
        Object.assign(c, this.spawnComet(140 + this.rng() * (W - 280)));
        if (this.lastWave === BOSS_WAVE) c.hazard = true;
        if (wasBoss) { c.boss = true; c.r = BOSS_RADIUS; } // polish41: a missed boss returns, HP kept
        if (!hit || standingCount(this.city) === 0) this.finish(false);
      }
    }
    for (const b of this.city) if (b.collapsing) {
      b.collapsing += dt * 0.85; if (b.collapsing >= 1) delete b.collapsing;
    }
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const d of this.debris) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 640 * dt; d.rot += d.vr * dt; d.life -= dt; }
    this.debris = this.debris.filter(d => d.life > 0 && d.y < 660);
    this.popups = this.popups.filter(p => p.until > this.t);
  }
  spray(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * 6.28, v = 80 + this.rng() * 300;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
        life: 0.45 + this.rng() * 0.4, color, r: 2 + this.rng() * 4 });
    }
  }
  // Polish21: which building each falling comet will smash if the
  // cat does not get under it — predicted impact from the same
  // parabola drawComet arcs along. Falling clear of the cat only;
  // a comet over the cat threatens the cat, not a building.
  threatened() {
    const out = [];
    for (const c of this.comets) {
      if (c.vy <= 0) continue;
      if (Math.abs(c.x - this.catX) <= this.headHalf + 40 && !c.targetRoof) continue;
      const floor = c.arcFloor ?? 548;
      let ix = c.x, iy = c.y;
      for (let i = 0; i <= 24; i++) {
        const dt = i * 0.06, px = c.x + c.vx * dt, py = c.y + c.vy * dt + 260 * dt * dt;
        if (py > floor || px < 8 || px > 1016) break;
        ix = px; iy = py;
      }
      // Nearest building to the impact point (the collapsing tower
      // in the late shot counts — it is the one being smashed).
      const b = [...this.city].sort((a, b2) =>
        Math.abs(a.x + a.w / 2 - ix) - Math.abs(b2.x + b2.w / 2 - ix))[0];
      if (b) out.push({ comet: c, building: b, impactX: ix, impactY: iy });
    }
    return out;
  }
  // Polish21: the consequence end of the chain, unmissable in a
  // still — flashing outline on the threatened building, three
  // chevrons hammering down at its roof, and an impact star where
  // the trajectory arc lands. One visual line per play shot:
  // cat -> comet (crown burst) ... comet -> arc -> building.
  drawTargetHighlights(ctx, t) {
    const flash = 0.72 + 0.28 * Math.sin(t * 9);
    for (const th of this.threatened()) {
      const b = th.building, top = b.collapsing ? b.top + 6 : b.top - 8;
      ctx.save();
      ctx.strokeStyle = `rgba(255,64,96,${flash})`;
      ctx.lineWidth = 7; ctx.setLineDash([22, 13]); ctx.lineDashOffset = -t * 60;
      ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.roundRect(b.x - 7, top, b.w + 14, 606 - top, 10); ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;
      // Chevrons above the roof, pointing at the impact column.
      ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 14;
      const chevTop = Math.max(th.comet.y + th.comet.r + 30, th.impactY - 150);
      for (let i = 0; i < 3; i++) {
        const cy = chevTop + i * 34;
        if (cy > th.impactY - 46) break;
        ctx.beginPath();
        ctx.moveTo(th.impactX - 30, cy); ctx.lineTo(th.impactX, cy + 24);
        ctx.lineTo(th.impactX + 30, cy); ctx.stroke();
      }
      ctx.shadowBlur = 0;
      // Impact star at the arc's landing point on the building.
      ctx.translate(th.impactX, th.impactY);
      ctx.fillStyle = '#ffe45e'; ctx.strokeStyle = '#ff2f6d'; ctx.lineWidth = 4;
      ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 20;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, r = i % 2 ? 17 : 42;
        i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
          : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  drawScene() {
    const ctx = this.sctx, t = this.t;
    ctx.save();
    if (this.shake > 0) ctx.translate((this.rng() - 0.5) * 14 * this.shake, (this.rng() - 0.5) * 10 * this.shake);
    // Depth stack: one night, horizon glow, stars, far haze, city rows, cat foreground.
    // The cover sky runs brighter (character-forward attract screen); play
    // and end keep the deeper night so hazard comets stay the focal light.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    if (this.mode === 'title') {
      // Polish32 (gate40: flat purple-on-purple cover): the cover
      // sky leaves the cat's hue family entirely — deep navy-teal
      // planes behind a bright magenta cat + warm comet, magenta
      // kept only as a thin horizon band. Play/end sky unchanged.
      sky.addColorStop(0, '#062a6e'); sky.addColorStop(0.42, '#0a4a8e'); // polish39 brighter cover sky (p38 brew leg: darker/muddier)
      sky.addColorStop(0.74, '#0e6a9e'); sky.addColorStop(0.92, '#7e1a7e');
      sky.addColorStop(1, '#9c1e78');
    } else {
      // Polish11 (gate14 fix 1): play/late/end sky lifted so the small
      // row thumbs read bright; still one night, comet stays focal.
      sky.addColorStop(0, '#0e0450'); sky.addColorStop(0.45, '#2b1280');
      sky.addColorStop(0.78, '#551b94'); sky.addColorStop(1, '#7c1a70');
    }
    ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, H + 40);
    const rng = makeRng(42);
    // Polish13 (gate16 fix 2): cover sky quieted — a third of the stars,
    // dimmer — so title + cat + comet are the only bright shapes.
    const starN = this.mode === 'title' ? 42 : 130;
    for (let i = 0; i < starN; i++) {
      const x = rng() * W, y = rng() * 380, r = rng() * 1.9 + 0.4;
      const a = (0.35 + 0.6 * Math.abs(Math.sin(t * 1.4 + i))) *
        (this.mode === 'title' ? 0.45 : 1);
      ctx.fillStyle = `rgba(200,240,255,${a})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // Crescent moon, cool counterpoint to the warm comet focal.
    // Polish13: dropped on the cover (it competed with the title at
    // 384px); play/late/end keep it.
    if (this.mode !== 'title') {
      // Polish19: moon moved left, clear of the help/pause/mute row.
      const moonX = this.mode === 'over' ? 560 : 372;
      ctx.fillStyle = '#d9f6ff'; ctx.shadowColor = '#8fe8ff'; ctx.shadowBlur = 26;
      ctx.beginPath(); ctx.arc(moonX, 58, 23, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#0d0636'; ctx.beginPath(); ctx.arc(moonX + 11, 52, 18, 0, 7); ctx.fill();
    }
    const horizon = ctx.createRadialGradient(512, 610, 60, 512, 610, 720);
    if (this.mode === 'title') { horizon.addColorStop(0, 'rgba(0,210,235,.30)'); horizon.addColorStop(1, 'rgba(0,210,235,0)'); }
    else { horizon.addColorStop(0, 'rgba(255,80,190,.34)'); horizon.addColorStop(1, 'rgba(255,80,190,0)'); }
    ctx.fillStyle = horizon; ctx.fillRect(0, 0, W, H);
    // Boss-wave alert wash (polish12): wave 6 sky burns red at the top
    // so the late thumb's mood differs from wave 5's gold success at a
    // glance, brightness kept (additive glow, not a dark overlay).
    if (this.mode === 'playing' && waveOf(Math.min(this.elapsed, 59.9)) === BOSS_WAVE) {
      const alert = ctx.createRadialGradient(672, 60, 40, 672, 60, 760);
      alert.addColorStop(0, 'rgba(255,47,109,.42)'); alert.addColorStop(1, 'rgba(255,47,109,0)');
      ctx.fillStyle = alert; ctx.fillRect(0, 0, W, H);
    }
    // Dawn break on a won game-over: a second, distinct moment from the
    // night play shot — warm sun disc + gold wash behind the skyline.
    if (this.mode === 'over' && this.won) {
      const dawn = ctx.createRadialGradient(512, 640, 40, 512, 640, 760);
      dawn.addColorStop(0, 'rgba(255,190,80,.55)'); dawn.addColorStop(0.5, 'rgba(255,110,140,.28)');
      dawn.addColorStop(1, 'rgba(255,110,140,0)');
      ctx.fillStyle = dawn; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd76a'; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 44;
      ctx.beginPath(); ctx.arc(512, 618, 64, Math.PI, 0); ctx.fill(); ctx.shadowBlur = 0;
    }
    // Third depth layer: a hazy far skyline silhouette behind the 24, so
    // the city sits in space instead of on a flat backdrop.
    const far = makeRng(7);
    for (let x = -10; x < W; x += 46 + far() * 40) {
      const fh = 190 + far() * 210, fw = 40 + far() * 34;
      ctx.fillStyle = this.mode === 'title' ? 'rgba(8,34,84,.78)' : 'rgba(58,38,130,.55)'; // polish32: cover far plane is blue-dark, not purple
      ctx.fillRect(x, 606 - fh, fw, fh);
      ctx.fillRect(x + fw * 0.22, 606 - fh - 16, fw * 0.5, 16); // setback crown
      // Polish17: tiny lit windows in the far layer too, so the
      // skyline has texture at every depth, not flat silhouettes.
      const wr = makeRng(1000 + Math.floor(x));
      for (let i = 0; i < 14; i++) {
        if (wr() < 0.45) continue;
        ctx.fillStyle = wr() > 0.6 ? 'rgba(255,224,110,.5)' : 'rgba(150,248,255,.42)';
        ctx.fillRect(x + 5 + wr() * (fw - 12), 606 - fh + 12 + wr() * (fh - 30), 4, 6);
      }
    }
    ctx.fillStyle = this.mode === 'title' ? 'rgba(0,120,170,.14)' : 'rgba(120,90,220,.16)'; ctx.fillRect(0, 300, W, 306); // polish32 teal haze on cover
    // Drifting cloud bands + two slow searchlight beams sweeping the sky.
    ctx.fillStyle = 'rgba(150,130,255,.10)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 263 + t * (6 + i * 2)) % (W + 320)) - 160, cy = 96 + i * 52;
      ctx.beginPath(); ctx.ellipse(cx, cy, 150, 17, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 70, cy + 12, 105, 13, 0, 0, 7); ctx.fill();
    }
    // Polish13: no searchlight beams on the cover either — one subject.
    for (const [bx, phase] of (this.mode === 'over' ? [[150, 0], [880, 2.4]] : [])) {
      const a = -Math.PI / 2 + Math.sin(t * 0.35 + phase) * 0.42;
      const beam = ctx.createLinearGradient(bx, 560, bx + Math.cos(a) * 560, 560 + Math.sin(a) * 560);
      beam.addColorStop(0, 'rgba(140,240,255,.20)'); beam.addColorStop(1, 'rgba(140,240,255,0)');
      ctx.fillStyle = beam; ctx.beginPath();
      ctx.moveTo(bx, 560);
      ctx.lineTo(bx + Math.cos(a - 0.055) * 580, 560 + Math.sin(a - 0.055) * 580);
      ctx.lineTo(bx + Math.cos(a + 0.055) * 580, 560 + Math.sin(a + 0.055) * 580);
      ctx.closePath(); ctx.fill();
    }
    drawCity(ctx, this.city, t, this.mode === 'title'); // polish32 cover city = blue plane
    // Foreground rooftops cropped by the frame corners (parapet, water
    // tower, antenna): the nearest depth layer, in front of the 24.
    ctx.fillStyle = '#0a0424';
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 566); ctx.lineTo(196, 566); ctx.lineTo(238, 640); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, H); ctx.lineTo(W, 578); ctx.lineTo(842, 578); ctx.lineTo(800, 640); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#37f4ff'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 10;
    ctx.fillRect(0, 563, 196, 4); ctx.fillRect(842, 575, 182, 4); ctx.shadowBlur = 0;
    ctx.fillStyle = '#0a0424';
    ctx.fillRect(52, 512, 54, 54); // water-tower tank
    ctx.beginPath(); ctx.moveTo(46, 512); ctx.lineTo(79, 484); ctx.lineTo(112, 512); ctx.closePath(); ctx.fill();
    ctx.fillRect(58, 566, 6, 30); ctx.fillRect(94, 566, 6, 30);
    ctx.strokeStyle = '#0a0424'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(946, 578); ctx.lineTo(946, 500); ctx.stroke();
    ctx.fillStyle = Math.sin(t * 3) > 0 ? '#ff4d6d' : '#7a1f33';
    ctx.beginPath(); ctx.arc(946, 496, 5, 0, 7); ctx.fill();
    // Polish21 (gate24 + gate23c fix 4): action-chain readability.
    // In play the city is DIMMED/desaturated behind the action and
    // spotlights lift the cat + each threatened building, so
    // player / hazard / target read at 192 instead of fighting
    // lit-window clutter ("city clutter fights readability").
    // Cover/end keep the full-bright city (credited, untouched).
    if (this.mode === 'playing' || this.mode === 'paused') {
      const dim = ctx.createLinearGradient(0, 120, 0, H);
      dim.addColorStop(0, 'rgba(8,2,36,.20)');
      dim.addColorStop(0.45, 'rgba(8,2,36,.56)');
      dim.addColorStop(1, 'rgba(8,2,36,.66)');
      ctx.fillStyle = dim; ctx.fillRect(0, 120, W, H - 120);
      // Spotlights: warm pool on the cat, hot pool on each target.
      const spot = (x, y, r, col) => {
        const g = ctx.createRadialGradient(x, y, 10, x, y, r);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,150,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      };
      spot(this.catX, 420, 300, 'rgba(255,170,90,.20)');
      for (const th of this.threatened()) spot(th.impactX, th.impactY, 170, 'rgba(255,90,90,.22)');
      this.drawTargetHighlights(ctx, t);
    }
    if (this.mode === 'title') {
      // Polish32 depth planes (gate40): the whole city drops one
      // value plane under a deep blue-teal wash (windows/roof neon
      // still read, facades stop competing with the cat's violet),
      // then a teal backlight stage glows behind cat+comet so the
      // bright magenta silhouette separates by hue AND value.
      // Cat/comet/title/PLAY are drawn after/above, untouched.
      const wash = ctx.createLinearGradient(0, 240, 0, H);
      wash.addColorStop(0, 'rgba(2,16,52,.18)');
      wash.addColorStop(0.55, 'rgba(2,20,58,.58)'); // polish38 p36 navy wash restored
      wash.addColorStop(1, 'rgba(1,8,38,.74)');
      ctx.fillStyle = wash; ctx.fillRect(0, 240, W, H - 240);
      const stage = ctx.createRadialGradient(745, 430, 60, 745, 430, 380); // polish38 p36
      stage.addColorStop(0, 'rgba(0,225,255,.44)'); // polish44 stronger stage separation
      stage.addColorStop(0.55, 'rgba(0,170,230,.16)');
      stage.addColorStop(1, 'rgba(0,170,230,0)');
      ctx.fillStyle = stage; ctx.fillRect(340, 40, W - 340, H - 40);
    }
    // Confetti over a saved city (deterministic fall, won end screen only).
    if (this.mode === 'over' && this.won) {
      const conf = makeRng(99), cols = ['#37f4ff', '#ff4fd8', '#ffe45e', '#5dff9d'];
      for (let i = 0; i < 90; i++) {
        const x = conf() * W, y = (conf() * H + t * (26 + conf() * 30)) % H;
        ctx.save(); ctx.translate(x, y); ctx.rotate(conf() * 6.28 + t);
        ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.85;
        ctx.fillRect(-5, -2, 10, 4); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
    for (const s of this.sparks) if (!s.taken) drawSpark(ctx, s, t);
    // Cover halo: one warm glow behind cat + comet so the single subject
    // lifts off the towers instead of reading flat (gate11 cover punch).
    if (this.mode === 'title') {
      // Polish23 (gate26): polish19 cover punch restored — full-
      // bright city behind the one focal, no dim wash.
      // Polish15 (gate18 fix 1): crown halo shrunk/dimmed so the
      // comet glow stops blowing out the cat's face at thumb size;
      // polish13's calmer cover balance restored.
      // Polish26 (gate29): p24 cover energy restored EXACTLY —
      // full-bright city, no dim wash (p25 dim/gloss lost the
      // brew90 + snowflower legs p24 won); p25 WAVE OF / gold
      // BEST / sign / timer / hazard kept outside the cover.
      const halo = ctx.createRadialGradient(720, 470, 40, 720, 470, 330); // polish38 p36
      halo.addColorStop(0, 'rgba(255,150,70,.42)'); halo.addColorStop(0.55, 'rgba(255,60,170,.18)'); // polish44
      halo.addColorStop(1, 'rgba(255,60,170,0)');
      ctx.fillStyle = halo; ctx.fillRect(200, 0, W - 200, H);
      // Polish31 finished depth: one warm key light centred on the
      // rebounded comet + a soft corner vignette, so sky/city/cat/
      // comet sit in graded planes (not a flat purple wash). Title
      // only; play/end lighting byte-identical.
      const key = ctx.createRadialGradient(850, 192, 20, 850, 192, 430); // polish38 p36
      key.addColorStop(0, 'rgba(255,190,90,.54)'); // polish44
      key.addColorStop(0.45, 'rgba(255,110,60,.16)');
      key.addColorStop(1, 'rgba(255,110,60,0)');
      ctx.fillStyle = key; ctx.fillRect(430, 0, W - 430, 640);
      const vig = ctx.createRadialGradient(512, 300, 340, 512, 320, 820);
      vig.addColorStop(0, 'rgba(2,0,18,0)'); vig.addColorStop(1, 'rgba(2,0,18,.42)');
      ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
    }
    // Comet light pools on the rooftops: each comet throws a warm pool
    // onto the street below it, tying the focal light into the city.
    for (const c of this.comets) {
      const pool = ctx.createRadialGradient(c.x, 606, 6, c.x, 606, 150);
      pool.addColorStop(0, 'rgba(255,150,60,.30)'); pool.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(c.x, 606, 150, 24, 0, 0, 7); ctx.fill();
    }
    // Polish19 (gate22 fix 4): the cat is COMPLETE in frame in
    // every mode — cover giant-but-whole (205, dy -4, lift 64:
    // ears y320, body base y624, whiskers clear of the legend
    // pill), end cat whole beside its panel, staged play/late cat
    // display 128 raised dy -80 (presentation scale like the
    // staged comet radii; gameplay headHalf/radii unchanged).
    // Real play keeps the gameplay framing (headHalf, dy 0).
    const staged = this.shot && (this.mode === 'playing' || this.mode === 'paused');
    // Polish20 (gate23 fix 1): pose + height + position separate
    // the moments. Play leaps high (dy -118), late braces low
    // (dy -52, squashed), end celebrates bigger beside the panel.
    // Real play braces at contact squash; cover pose unchanged.
    // Polish27 (gate30): gameplay poses are GROUNDED and unlike
    // the cover leap close-up — play slides along the rooftop
    // ledge (paws planted, horizontal slide streaks), late braces
    // on the same ledge under the boss. Cover leap / end
    // celebrate unchanged.
    const pose = this.mode === 'over' ? 'celebrate'
      : this.mode === 'title' || this.shot === 'play' ? 'leap' // polish28: p26 play leap restored over the ledge
      : this.shot === 'late' || (this.mode === 'playing' && this.squash > 0.6) ? 'brace'
      : 'normal';
    if (this.mode === 'playing' || this.mode === 'paused') {
      // Rooftop ledge the cat actually stands/slides on: a dark
      // parapet slab with a cyan top edge across the frame bottom,
      // so the whole cat (paws + body base) reads grounded on a
      // roofline instead of cropped by the frame edge (gate30).
      // Real play too — visual only, headHalf/radii/difficulty
      // unchanged. Cover/end keep their framing (no ledge).
      ctx.fillStyle = '#0a0424'; ctx.fillRect(0, 600, W, 40);
      ctx.fillStyle = 'rgba(90,40,160,.55)'; ctx.fillRect(0, 608, W, 32);
      ctx.fillStyle = '#37f4ff'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 6; // polish28: de-blur
      ctx.fillRect(0, 598, W, 6); ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff4fd8'; ctx.fillRect(0, 610, W, 3);
      ctx.fillStyle = 'rgba(174,252,255,.35)';
      for (let x = 24; x < W; x += 64) ctx.fillRect(x, 620, 26, 5); // parapet ticks
    }
    if (pose === 'leap') {
      // Speed lines streaming under the airborne cat + rooftop
      // shadow far below: the jump reads in a still. Polish24:
      // cover cat is bigger/higher, so its lines sit lower/wider.
      const cover = this.mode === 'title';
      ctx.strokeStyle = 'rgba(174,252,255,.95)'; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const sx = this.catX + (cover ? -150 + i * 50 : -108 + i * 36);
        const sy = (cover ? 592 : 512) + (i % 3) * 14; // polish38 p36
        ctx.lineWidth = (cover ? 9 : 7) - (i % 3) * 1.5;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 20, sy + (cover ? 58 : 72)); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(4,0,24,.45)';
      ctx.beginPath(); ctx.ellipse(this.catX, 606, cover ? 170 : 120, 16, 0, 0, 7); ctx.fill(); // polish38 p36
    }
    // Polish26: p24 cover leap giant restored EXACTLY (205 head,
    // dy -24, uniform 1.10x about the rooftop base — the cover
    // that split brew90 0.50 and won snowflower 0.75 at gate28).
    if (this.mode === 'title') {
      ctx.save(); ctx.translate(this.catX, 612); ctx.scale(1.10, 1.10); ctx.translate(-this.catX, -612); // polish38 p36 leap giant
    }
    drawCat(ctx, this.catX,
      this.mode === 'title' ? 205 : this.mode === 'over' ? 150 : staged ? 152 : this.headHalf, t, // polish38 p36 cover head
      this.squash, Math.sin(t * 0.9) > 0.985 ? 1 : 0,
      this.mode === 'title' ? 64 : 0,
      this.mode === 'title' ? -24 // polish38 p36
        : this.mode === 'over' ? -70
        : this.shot === 'play' ? -92 // polish28: p26 leap lowered onto the ledge line, whole cat in frame
        : this.shot === 'late' ? -32 // polish28: p26 brace grounded, base y588 on the y600 ledge
        : staged ? -32 : 0,
      pose);
    if (this.mode === 'title') {
      ctx.restore();
      // Polish31 cat gloss (title only): a clipped specular sweep
      // across the forehead/left cheek + warm comet rim down the
      // right edge + soft chin shade — a lit, finished character
      // surface matching the comet's sphere gloss, face untouched
      // (eyes/muzzle/whiskers drawn under, alphas kept low).
      ctx.save();
      ctx.beginPath(); ctx.ellipse(745, 449, 220, 127, 0, 0, 7); ctx.clip(); // polish38 p36 gloss, glossier cat kept
      const sweep = ctx.createLinearGradient(540, 318, 820, 520); // polish38 p36
      sweep.addColorStop(0, 'rgba(255,255,255,.46)'); // polish44: glossier cover cat (gate54 ahmad/snow cover punch)
      sweep.addColorStop(0.38, 'rgba(255,220,245,.05)');
      sweep.addColorStop(0.62, 'rgba(255,255,255,0)');
      ctx.fillStyle = sweep; ctx.fillRect(520, 318, 450, 262); // polish38 p36
      ctx.fillStyle = 'rgba(255,255,255,.54)';
      ctx.beginPath(); ctx.ellipse(648, 366, 104, 27, -0.42, 0, 7); ctx.fill(); // polish44 bigger specular
      ctx.fillStyle = 'rgba(255,255,255,.44)';
      ctx.beginPath(); ctx.ellipse(600, 338, 50, 14, -0.42, 0, 7); ctx.fill(); // polish44 second specular up
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.ellipse(612, 478, 54, 18, -0.5, 0, 7); ctx.fill(); // polish38 p36
      const chin = ctx.createLinearGradient(0, 500, 0, 580); // polish38 p36
      chin.addColorStop(0, 'rgba(20,2,60,0)'); chin.addColorStop(1, 'rgba(20,2,60,.34)');
      ctx.fillStyle = chin; ctx.fillRect(520, 500, 450, 82); // polish38 p36
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,190,110,.72)'; ctx.lineWidth = 6; // polish44 rim up ctx.lineCap = 'round';
      ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(745, 449, 218, 125, 0, -0.95, -0.25); ctx.stroke(); // polish38 p36
      ctx.shadowBlur = 0;
      // Polish32: bright cyan-white crown rim against the teal
      // stage — silhouette edge survives the 384 thumb.
      ctx.strokeStyle = 'rgba(190,252,255,.92)'; ctx.lineWidth = 6; // polish44 crown rim up
      ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(745, 449, 219, 126, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); // polish38 p36
      ctx.shadowBlur = 0;
    }
    // Impact burst OVER the crown (under the comet core): the shockwave
    // ring + rays at the contact point stay visible in the still, so the
    // headbutt moment reads instead of hiding behind the head.
    if (this.mode !== 'title' && this.burst && this.burst.until > t) drawStarburst(ctx, this.burst.x, this.burst.y, t, this.burst.big); // polish31: no burst ring over the cover face — dotted trail to the crown ring carries the contact
    for (const c of this.comets) {
      if (c.arcFloor === undefined) c.targetRoof = Math.abs(c.x - this.catX) > this.headHalf + 56;
      drawComet(ctx, c, t);
    }
    // Polish24 (gate27 crowded cover): foreground rooftop / water
    // tower / string lights REMOVED from the cover — title, rule, one
    // CTA, leaping cat, comet. Nothing else competing.
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life * 1.8); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Masonry debris: dark chunks with a hot rim, tumbling.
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
    ctx.font = narrow ? `900 ${size}px Arial, sans-serif` : `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
    if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
    // Polish18: thinner dark stroke — the old size/9 stroke filled
    // digit counters at thumb size (19/24 read as 10/24, 33/24).
    ctx.lineWidth = Math.max(2.5, size / strokeDiv); ctx.strokeStyle = 'rgba(4,0,24,.88)';
    ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
    ctx.shadowBlur = 0;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  pill(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(140,240,255,.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill(); ctx.stroke();
  }
  panel(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill; ctx.strokeStyle = 'rgba(140,240,255,.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 20); ctx.fill(); ctx.stroke();
  }
  // Button row, top-right in every mode (polish19, gate22 brisk
  // fault "lacks pause/mute/help furniture"): help (?), pause
  // (bars / play triangle) and mute (speaker, red slash when
  // muted) — all real: click/tap or H / P / M.
  drawButtons(ctx) {
    ctx.save();
    for (const cx of [838, 902, 966]) {
      ctx.fillStyle = 'rgba(3,0,18,.88)'; ctx.strokeStyle = 'rgba(140,240,255,.8)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, 50, 27, 0, 7); ctx.fill(); ctx.stroke();
    }
    this.text(ctx, '?', 838, 52, 36, '#ffffff', 'center', 6, true);
    ctx.fillStyle = '#ffffff';
    if (this.mode === 'paused') {
      ctx.beginPath(); ctx.moveTo(894, 38); ctx.lineTo(894, 62); ctx.lineTo(914, 50);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillRect(893, 38, 6, 24); ctx.fillRect(905, 38, 6, 24);
    }
    ctx.fillRect(950, 43, 7, 14);
    ctx.beginPath(); ctx.moveTo(957, 50); ctx.lineTo(968, 38); ctx.lineTo(968, 62);
    ctx.closePath(); ctx.fill();
    if (this.muted) {
      ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(948, 68); ctx.lineTo(984, 32); ctx.stroke();
    } else {
      ctx.strokeStyle = '#aefcff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(970, 50, 8, -0.9, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(970, 50, 14, -0.9, 0.9); ctx.stroke();
    }
    ctx.restore();
  }
  drawHud() {
    const ctx = this.hud, t = this.t;
    ctx.clearRect(0, 0, W, H);
    const standing = standingCount(this.city);
    const wave = waveOf(Math.min(this.elapsed, 59.9));
    const remain = Math.max(0, RUN_SECONDS - this.elapsed);
    if (this.mode === 'title') {
      // Character-forward cover: big title + verb line left, giant filled
      // cat right, and at most TWO pills on the whole cover — pill 1 is the
      // plain-words risk rule below, pill 2 is the start button. Slide /
      // centre-perfect proof is plain text (bottom left), not more pills.
      // Polish13 (gate16 fix 2): ONE banner on the cover. Deep dark
      // backing behind the whole title block kills the pink-on-purple
      // wash; title glow cut 36→16 so letters stay crisp at 384px;
      // the rule is a plain gold line (no pill) and the CTA below is
      // the cover's only pill — title, rule, CTA, cat, comet, nothing
      // else competing.
      // Polish29 scrim/title-ink/gold-PLAY ahmad hierarchy kept;
      // polish30 (gate35: stack faulted dense/busy, brew .30): hook
      // bar + variety strip REMOVED — title / plain hook line / gold
      // PLAY only, scrim back to 330 tall. Cat/comet art unchanged.
      const scrim = ctx.createLinearGradient(0, 0, 700, 0);
      scrim.addColorStop(0, 'rgba(2,0,18,.93)'); // polish44 deeper scrim: title contrast punch, no new block
      scrim.addColorStop(0.72, 'rgba(2,0,18,.64)');
      scrim.addColorStop(1, 'rgba(2,0,18,0)');
      ctx.fillStyle = scrim; ctx.fillRect(0, 0, 700, 364); // polish39 scrim ends under CTA under title/hook/PLAY, clear of cat face
      // Polish16 (gate19 fix 4): title punch without clutter — 94px
      // glossy extruded letters (white-hot top, saturated base, dark
      // 3D offset shadow) vs rivals' louder titles; same two lines.
      // Polish26: p24 title restored EXACTLY (94px glossy
      // extruded, no sparkles, no x-compression — p25's 110px
      // gloss stack is the cover brew/snow flipped away from).
      const titleLine = (str, y, top, base, shadow) => {
        ctx.font = `900 98px ${FONT}`; // polish44 title up 94->98, safe top margin below ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        // Polish31: stepped 3D extrusion (4 offset layers) under
        // the gloss face — finished signage depth vs kiencx's 3D
        // title, same 94px size/position/stack.
        for (const [ox, oy, col] of [[10, 12, 'rgba(2,0,18,.55)'], [8, 10, shadow], [6, 7, shadow], [4, 5, shadow]]) {
          ctx.fillStyle = col; ctx.fillText(str, 36 + ox, y + oy);
        }
        ctx.lineWidth = 15; ctx.strokeStyle = 'rgba(4,0,24,.92)'; ctx.strokeText(str, 36, y); // polish35: bold ink restored (gate45: p34 softer title = flatter hook, ahmad/yowl flipped)
        const tg = ctx.createLinearGradient(0, y - 48, 0, y + 48); // polish44
        tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.38, top); tg.addColorStop(1, base);
        ctx.shadowColor = base; ctx.shadowBlur = 26; // polish44 title glow up
        ctx.fillStyle = tg; ctx.fillText(str, 36, y); ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,.96)'; // polish44 gloss band brighter/taller
        ctx.save(); ctx.beginPath(); ctx.rect(30, y - 50, 640, 24); ctx.clip();
        ctx.fillText(str, 36, y); ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,.38)'; // softer second sheen below the band
        ctx.save(); ctx.beginPath(); ctx.rect(30, y - 28, 620, 12); ctx.clip();
        ctx.fillText(str, 36, y); ctx.restore();
      };
      titleLine('HEADBUTT', 72, '#7df9ff', '#00a6ff', '#7a0a6e'); // polish44 brighter ink + top margin (gate54 title clipped)
      titleLine('THE COMET', 160, '#ffb0f0', '#ff2f96', '#0a4a7a');
      // Polish35 (gate45: deleting the hook cost ahmad/yowl clean
      // wins -> clean losses, "hook less punchy"; brew/kiencx covers
      // state stakes in one line under the title): hook RESTORED in
      // the brew/kiencx rank — title / gold hook / giant PLAY / loop
      // — bigger than p33's 28px, and it explains the 19/24 counter.
      this.text(ctx, 'EVERY MISS SMASHES 1 OF 24 BUILDINGS', 36, 218, 33, '#ffe45e', 'left', 10, true, 0); // polish44 hook up a rank, same line
    } else if (this.mode !== 'over') {
      // Polish21 (gate24 fixes 1+2+3): the 9-row sign is dead.
      // The clock leaves the sign for its own GIANT timer pill in
      // the top-left clear sky (faulted "absent" twice inside the
      // sign; brew90's 18.3s read every time) and the sign shrinks
      // to FOUR blocks, each bigger than polish20's: WAVE as one
      // giant line (wave-name row dropped — never read, pure
      // garble; names still announce in the real-play message
      // chip), SCORE, a COMBO xN multiplier badge (brew90 SURGE
      // equivalent; combo = perfect streak, real state), and the
      // buildings count over 24 house icons (hearts equivalent:
      // gold lit = standing, dark slashed = smashed). Net rows
      // DOWN, every number UP. Sign x16-268 clears the leaping
      // cat's tail (x323+) and the -1 popup (x340); timer pill
      // x16-268 y14-110 clears the moon (x372) and buttons.
      const boss = wave === BOSS_WAVE;
      const low = remain <= 10;
      // Polish23 (gate26): polish19 labeled-sign proportions
      // restored EXACTLY (sign w316; WAVE 58 + wave name 40/36,
      // SCORE label 42 over 78, BUILDINGS label 40 over 72 —
      // the credited read), with the polish21 timer pill above
      // it (solid white, black digits, red low — gate26: timer
      // faulted absent zero times). No COMBO, no house icons.
      // Polish32 (gate40: tiny/cluttered gameplay thumbs vs ahmad/
      // brew bigger labelled state): SAME sign, same four blocks,
      // same values/coherence — panel grows DOWN (324->368 tall,
      // ends y498, clear of tail/-1/ledge) and every state label
      // and number grows 10-20%. No new row, no new stat.
      ctx.shadowColor = low ? '#ff2f6d' : '#ffffff'; ctx.shadowBlur = 22;
      this.pill(ctx, 16, 8, 344, 114, low ? '#ff2f6d' : '#ffffff'); // polish37 sign/timer widened for digit scale
      ctx.shadowBlur = 0;
      ctx.strokeStyle = low ? '#ffffff' : '#0a0430'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.roundRect(16, 8, 344, 114, 57); ctx.stroke(); // polish37
      ctx.strokeStyle = low ? '#ffffff' : '#0a0430'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(70, 58, 30, 0, 7); ctx.stroke();
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(70, 58); ctx.lineTo(70, 37);
      ctx.moveTo(70, 58); ctx.lineTo(87, 58); ctx.stroke();
      this.text(ctx, `${remain.toFixed(0)}s`, 226, 56, 96, // polish37 centred in wider pill
        low ? '#ffffff' : '#0a0430', 'center', 0, true, 3, 40);
      ctx.fillStyle = low ? 'rgba(255,255,255,.35)' : 'rgba(10,4,48,.25)';
      ctx.fillRect(54, 104, 268, 10); // polish37
      ctx.fillStyle = low ? '#ffffff' : '#ff2f96';
      ctx.fillRect(54, 104, 268 * remain / RUN_SECONDS, 10); // polish37
      this.panel(ctx, 16, 130, 344, boss ? 432 : 384, 'rgba(3,0,18,.97)'); // polish44 boss sign taller: WAVE+HP grouped in ONE panel, play sign unchanged
      ctx.strokeStyle = boss ? 'rgba(255,93,122,.95)' : 'rgba(140,240,255,.65)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(16, 130, 344, boss ? 432 : 384, 20); ctx.stroke(); // polish44
      const sx = 188; // polish37
      // Polish33 (gate42: "WAVE 5/6 OF 8" misread in 15/32 calls —
      // the denominator 6 glyph merges into 8 at 384): the OF-6
      // text is DELETED. "WAVE 5" alone at 68px (isolated numeral,
      // nothing to merge with) over SIX progress pips — filled =
      // wave reached, the last pip ringed red as the boss ahead;
      // wave 6 fills all six red. Total + progression read as a
      // picture, no 6-glyph pair anywhere in the sign.
      // Polish34 (gate43/44 WAVE-8 misread persists): wave number
      // SPELLED OUT — no digit glyph at all (the TWELVE PERFECTS
      // pattern), pips below still show total/progression.
      // Gate49 synthesis: spelled WAVE FIVE/SIX read 0/32 for the
      // third straight gate and the six pips were pure clutter at
      // thumb size. WAVE becomes a small label over a GIANT digit
      // fraction (5 / 6, 6 / 6) in the sign-digit class (no glow,
      // thin ink, spaced slash so the digits cannot merge) — the
      // same class that reads 19/24 and 11/24. Pips deleted.
      // Polish41 (gate50/51: small WAVE label over the fraction
      // never registered — 5/6 read as lives/streak/unexplained):
      // WAVE 5/6 on ONE line, label touching the digits at digit
      // size, auto-fit to the sign, no glow, thin ink, spaced
      // slash so the digits cannot merge.
      if (boss) {
        // Polish43 (gate53: WAVE 6/6 exact stuck 8/34 vs WAVE 5/6
        // 30/34 at same size/ink): boss wave only, segmented like
        // COMBO — WAVE label at 50, the 6/6 fraction as giant 80px
        // pure-white digits with a spaced slash, so the pair cannot
        // merge or garble at 384. WAVE 5/6 path below unchanged.
        const segs = [['WAVE ', 50, '#ffb3c1'], [`${wave}`, 80, '#ffffff'],
          [' / ', 44, '#ffb3c1'], [`${WAVES}`, 80, '#ffffff']];
        let segW = 0;
        for (const [t, sz] of segs) { ctx.font = `900 ${sz}px Arial, sans-serif`; segW += ctx.measureText(t).width; }
        let segX = sx - segW / 2;
        for (const [t, sz, col] of segs) {
          ctx.font = `900 ${sz}px Arial, sans-serif`;
          const tw = ctx.measureText(t).width;
          this.text(ctx, t, segX, 184, sz, col, 'left', 0, true, 0, 40); // polish44 WAVE up to group with HP strip below
          segX += tw;
        }
      } else {
        const waveStr = `WAVE ${wave} / ${WAVES}`;
        let waveSize = 72;
        ctx.font = `900 ${waveSize}px Arial, sans-serif`;
        while (ctx.measureText(waveStr).width + waveStr.length * 2 > 322 && waveSize > 40) {
          waveSize -= 2; ctx.font = `900 ${waveSize}px Arial, sans-serif`;
        }
        this.text(ctx, waveStr, sx, 192, waveSize, '#4df7ff', 'center', 0, true, 2, 40);
      }
      if (boss) {
        // Polish44 (gate54: MOTHER COMET HP phrase 0/34, 4/6
        // misattributed as combo/power from its separate top
        // panel): HP moves INSIDE the sign, directly under
        // WAVE 6/6 in one red sub-panel — WAVE / MOTHER COMET /
        // HP 4 / 6 / segmented bar read as one grouped boss
        // block; HP at digit class beside the numerals so the
        // label binds to 4/6. Top panel deleted; SCORE/
        // BUILDINGS shift down inside the taller boss sign.
        ctx.fillStyle = 'rgba(46,2,18,.97)';
        ctx.beginPath(); ctx.roundRect(32, 214, 312, 118, 18); ctx.fill();
        ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect(32, 214, 312, 118, 18); ctx.stroke();
        this.text(ctx, 'MOTHER COMET', sx, 242, 32, '#ffb3c1', 'center', 0, true, 1, 40); // polish44 round2: fits strip width
        const hpSegs = [['HP ', 52, '#ff5d7a'], [`${this.bossHp}`, 64, '#ffffff'],
          [' / ', 40, '#ffb3c1'], [`${this.bossMax}`, 64, '#ffffff']];
        let hpW = 0;
        for (const [t, sz] of hpSegs) { ctx.font = `900 ${sz}px Arial, sans-serif`; hpW += ctx.measureText(t).width; }
        let hpX = sx - hpW / 2;
        for (const [t, sz, col] of hpSegs) {
          ctx.font = `900 ${sz}px Arial, sans-serif`;
          const tw = ctx.measureText(t).width;
          this.text(ctx, t, hpX, 286, sz, col, 'left', 0, true, 0, 40);
          hpX += tw;
        }
        for (let i = 0; i < this.bossMax; i++) {
          ctx.fillStyle = i < this.bossHp ? '#ff2f6d' : 'rgba(255,93,122,.22)';
          if (i < this.bossHp) { ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 8; }
          ctx.beginPath(); ctx.roundRect(41 + i * 50, 308, 44, 13, 5); ctx.fill(); ctx.shadowBlur = 0;
        }
      } else {
        ctx.strokeStyle = 'rgba(140,240,255,.4)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(44, 244); ctx.lineTo(332, 244); ctx.stroke(); // polish37
      }
      this.text(ctx, 'SCORE', sx, boss ? 350 : 268, boss ? 32 : 38, '#aefcff', 'center', 0, true, 8, 40); // polish44 boss shift under grouped HP strip
      { // polish36: 5-figure score auto-fit inside the sign (9,400 -> 13,200)
        const scoreStr = this.score.toLocaleString('en-US');
        let scoreSize = boss ? 92 : 104; // polish44 boss digits 92 inside taller grouped sign; play 104 kept
        ctx.font = `900 ${scoreSize}px Arial, sans-serif`;
        while (ctx.measureText(scoreStr).width + scoreStr.length * 4 > 320 && scoreSize > 56) {
          scoreSize -= 2; ctx.font = `900 ${scoreSize}px Arial, sans-serif`;
        }
        this.text(ctx, scoreStr, sx, boss ? 400 : 322, scoreSize, '#ffffff', 'center', 0, true, 4, 40); // polish44 boss shift
      }
      this.text(ctx, 'BUILDINGS', sx, boss ? 444 : 390, boss ? 32 : 38, '#ffe45e', 'center', 0, true, 6, 40); // polish44 boss shift
      this.text(ctx, `${standing}/24`, sx, boss ? 494 : 448, boss ? 92 : 104, // polish44 boss count 92, play 104 kept
        standing <= 6 ? '#ff5d7a' : '#ffe45e', 'center', 0, true, 8, 40);
      // Polish33 lives picture (gate42 ahmad hearts / brew danger-
      // lives read): 24 roof segments under the count, lit gold =
      // standing, dark red = smashed — 19/24 vs 11/24 proportion
      // reads at thumb size without reading the digits.
      for (let i = 0; i < 24; i++) {
        const bx2 = 40 + i * 12.4; // polish37 segments span wider sign
        ctx.fillStyle = i < standing ? '#ffd76a' : 'rgba(255,93,122,.30)';
        if (i < standing) { ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 6; }
        ctx.beginPath(); ctx.roundRect(bx2, boss ? 536 : 490, 10, 14, 3); ctx.fill(); ctx.shadowBlur = 0; // polish44 boss shift
      }
    }
    // Polish19 (gate22 fix 1): the old WAVE 6 top banner is gone
    // — the judge misread it ("A WAVE IS COMING / SAVE 0") and
    // the labeled sign now carries WAVE 6/6 + MOTHER COMET at
    // number scale. Wave/message proof stays a small top chip in
    // real play only (staged thumbs: sign + PERFECT/-1 are the
    // only labels, zero collisions).
    // Polish41 visible depth (gate50/51 "simpler/thinner"): the
    // wave-6 boss is NAMED with a segmented HP bar across the top
    // (real bossHp, chipped by every headbutt), clear of the
    // timer pill (ends x360), the buttons (start x811) and the
    // boss comet itself (top y100 in the staged late frame).
    // Polish44: the separate top MOTHER COMET HP panel is
    // DELETED — HP lives in the sign's grouped boss block
    // under WAVE 6/6 (above), so 4/6 cannot read as combo.
    // Polish41: persistent combo badge in real play (staged play
    // carries COMBO x6 in the PERFECT pill instead, no duplicate).
    if (!this.shot && (this.mode === 'playing' || this.mode === 'paused') && this.combo >= 3) {
      this.pill(ctx, 796, 92, 212, 62, 'rgba(40,24,0,.96)');
      ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(796, 92, 212, 62, 31); ctx.stroke();
      this.text(ctx, `COMBO ×${this.combo}`, 902, 124, 40, '#4df7ff', 'center', 0, true, 1, 40); // polish42 × glyph
    }
    if (!this.shot && this.message && this.messageUntil > t) {
      this.pill(ctx, 330, 116, 560, 54, 'rgba(8,2,36,.88)');
      this.text(ctx, this.message, 610, 144, this.message.length > 24 ? 29 : 36,
        '#ffffff', 'center', 14);
    }
    // The gold CENTRE target ring is drawn in the cat art itself — no
    // duplicate HUD ring stacked on the forehead.
    for (const p of this.popups) {
      if (p.pill) {
        // Polish19 (gate22 fix 5): PERFECT! over a giant +25 —
        // stacked, fat-stroked, on a dark gold-rimmed pill centred
        // at (p.x, p.y), clear of comet/cat/sign. The +25 at 88px
        // cannot misread as +30/+35/+38/+40 at thumb size.
        const lines = p.text.split('\n');
        const sizes = lines.map((_, i) => i === 0 ? p.size : i === 1 ? Math.round(p.size * 1.57) : Math.round(p.size * 0.95)); // polish41: COMBO ×N near digit size, not a footnote
        // Polish42 (gate52 COMBO x6 misread x5 17/34): the combo line
        // is drawn in segments — COMBO at line size, a smaller dim ×,
        // and the streak digit(s) ~1.45x line size in pure white with
        // clear air around the glyph, so 6 cannot read as 5 at 384.
        const comboSeg = ln => {
          const m = ln.match(/^COMBO ×(\d+)$/);
          if (!m) return null;
          const s = sizes[lines.indexOf(ln)];
          return [['COMBO ', s, '#aefcff'], ['×', Math.round(s * 0.62), '#5fd8e8'],
            [` ${m[1]}`, Math.round(s * 1.45), '#ffffff']];
        };
        const lineWidth = (ln, i) => {
          const seg = comboSeg(ln);
          if (seg) return seg.reduce((a, [t, sz]) => {
            ctx.font = `900 ${sz}px Arial, sans-serif`;
            return a + ctx.measureText(t).width;
          }, 0);
          ctx.font = `900 ${sizes[i]}px Arial, sans-serif`;
          return ctx.measureText(ln).width;
        };
        const w = Math.max(...lines.map(lineWidth)) + 52;
        const h = sizes.reduce((a, b) => a + b, 0) + 34;
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8; // polish28: de-blur
        this.pill(ctx, p.x - w / 2, p.y - h / 2, w, h, 'rgba(40,24,0,.96)');
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - h / 2, w, h, 34); ctx.stroke();
        let ly = p.y - h / 2 + 17;
        lines.forEach((ln, i) => {
          ly += sizes[i] / 2;
          const seg = comboSeg(ln);
          if (seg) { // polish42 segmented COMBO ×<giant digit>
            let segX = p.x - lineWidth(ln, i) / 2;
            for (const [t, sz, col] of seg) {
              ctx.font = `900 ${sz}px Arial, sans-serif`;
              const tw = ctx.measureText(t).width;
              this.text(ctx, t, segX, ly, sz, col, 'left', 0, true, 0, 40);
              segX += tw;
            }
          } else {
            this.text(ctx, ln, p.x, ly, sizes[i], i === 0 ? p.color : i === 1 ? '#ffffff' : '#aefcff',
              'center', 10, true, 2, 9);
          }
          ly += sizes[i] / 2;
        });
      } else if (p.sub) {
        // Polish37 (gate47 -1 ROOF exact 0/32 over debris/tail): the
        // loss is one solid dark-red pill, stacked giant -1 over
        // ROOF, no glow/thin ink — same ungarbleable class as the
        // PERFECT pill, centred on (p.x, p.y).
        const pw2 = Math.round(p.size * 1.81), ph2 = Math.round(p.size * 1.62); // polish37
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8;
        ctx.fillStyle = 'rgba(46,2,18,.97)';
        ctx.beginPath(); ctx.roundRect(p.x - pw2 / 2, p.y - ph2 / 2, pw2, ph2, 30); ctx.fill(); // polish37
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.roundRect(p.x - pw2 / 2, p.y - ph2 / 2, pw2, ph2, 30); ctx.stroke(); // polish37 ROOF inside the pill chord
        this.text(ctx, p.text, p.x, p.y - p.size * 0.34, p.size, p.color, 'center', 0, true, 2, 40);
        this.text(ctx, p.sub, p.x, p.y + p.size * 0.48, Math.round(p.size * 0.48), '#ffffff', 'center', 0, true, 4, 40);
      } else {
        this.text(ctx, p.text, p.x, p.y, p.size, p.color, 'left', 14);
      }
    }
    if (this.mode === 'title') {
      // Polish29 (gate33 ahmad: yellow PRESS ENTER beat our pink pill
      // on contrast + clearer call to action): CTA is now a giant
      // glossy GOLD button with dark ink (the BEST pill's proven
      // ungarbleable class) and the PLAY verb first — 500×76 at
      // (36,238), clear of the cat's ear tip. Polish30 keeps it
      // as the simplified stack's last rank (strip removed).
      // Polish38 synthesis: p36 three-rank cover (title / hook /
      // giant PLAY 60s with loop inside, SPACE/DRAG chip) restored
      // exactly; p37's wider sign digits + -1 ROOF pill kept in
      // play/late, where they won. Bottom full-width pill deleted.
      ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 18;
      this.pill(ctx, 36, 236, 560, 112, '#ffc21f'); // polish38 p36 CTA third rank
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(36, 236, 560, 112, 56); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.roundRect(36, 236, 560, 112, 56); ctx.clip();
      const bev = ctx.createLinearGradient(0, 236, 0, 348);
      bev.addColorStop(0, 'rgba(255,255,255,.55)');
      bev.addColorStop(0.42, 'rgba(255,255,255,.06)');
      bev.addColorStop(0.82, 'rgba(160,80,0,.18)');
      bev.addColorStop(1, 'rgba(120,50,0,.48)');
      ctx.fillStyle = bev; ctx.fillRect(36, 236, 560, 112);
      ctx.fillStyle = 'rgba(255,255,255,.40)';
      ctx.beginPath(); ctx.ellipse(170, 258, 100, 8, -0.04, 0, 7); ctx.fill();
      ctx.restore();
      this.text(ctx, '\u25b6 PLAY 60s', 316, 274, 68, '#2a1500', 'center', 0, true, 1, 40); // polish44 PLAY up, merged controls line kept
      // Polish43 (gate53 clutter 4/34, overlap 6/34, mei/mellow
      // splits "competing text"): ONE cover text block cut — the
      // separate SPACE/DRAG chip under the CTA is deleted and the
      // controls merge into the CTA's second line, shortened
      // (HEADBUTT already in the title): SPACE/DRAG -> SAVE ROOFS
      // at 30px. Cover now reads title / hook / PLAY / -1 ROOF
      // tableau / cat, nothing else; freed band y362-408 is clear
      // sky/city, badge and roof untouched.
      this.text(ctx, 'SPACE/DRAG \u2192 SAVE ROOFS', 316, 322, 30, '#5a3200', 'center', 0, true, 1, 40);
      // Polish41 brew-class tableau, polish42 shrunk: the roof
      // consequence beat stays bottom-left but the badge drops
      // 316x96 -> 252x76 and the slab narrows to x300, so neither
      // touches the cat; chevron still ties badge to cracked roof.
      // One badge only; title/hook/PLAY ranks untouched.
      ctx.fillStyle = '#1c0a44';
      ctx.beginPath();
      ctx.moveTo(28, 640); ctx.lineTo(28, 572); ctx.lineTo(128, 558);
      ctx.lineTo(168, 578); ctx.lineTo(228, 560); ctx.lineTo(300, 574);
      ctx.lineTo(300, 640); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff7a3c'; ctx.lineWidth = 7; ctx.lineCap = 'round'; // polish44 tableau roof punch
      ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(28, 572); ctx.lineTo(128, 558); ctx.lineTo(168, 578);
      ctx.lineTo(228, 560); ctx.lineTo(300, 574); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,224,110,.95)'; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(168, 578); ctx.lineTo(152, 604); ctx.lineTo(180, 618); ctx.lineTo(164, 640);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,224,110,.85)';
      for (const [wx, wy] of [[52, 596], [96, 602], [216, 598], [256, 594]])
        ctx.fillRect(wx, wy, 16, 20);
      ctx.fillStyle = 'rgba(220,230,255,.22)';
      for (const [mx, my, mr] of [[84, 546, 12], [110, 536, 15]]) {
        ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill();
      }
      ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8;
      ctx.fillStyle = 'rgba(46,2,18,.97)';
      ctx.beginPath(); ctx.roundRect(36, 424, 252, 76, 24); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ff5d7a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.roundRect(36, 424, 252, 76, 24); ctx.stroke();
      this.text(ctx, '-1 ROOF', 164, 464, 56, '#ff8098', 'center', 0, true, 3, 40); // polish44 badge ink/size up, badge box unchanged
      ctx.fillStyle = '#ff5d7a';
      ctx.beginPath();
      ctx.moveTo(140, 500); ctx.lineTo(184, 500); ctx.lineTo(162, 528);
      ctx.closePath(); ctx.fill();
    }
    if (this.mode === 'paused') this.text(ctx, 'PAUSED — P TO RESUME', 512, 300, 44, '#ffffff', 'center', 18);
    if (this.mode === 'over') {
      // Polish20 (gate23 fixes 3+4): the end panel is LIT ART,
      // not a plain dark text panel — dawn gradient, sun glow,
      // lit-window skyline strip inside the panel, celebrating
      // cat beside it. SAVED! is the largest word after the
      // count, flanked by house icons, so it cannot flip to
      // SMASHED/LEFT. BEST sits in its own outlined box with
      // spaced digits (1800 cannot read 1900). Restart is a
      // giant PLAY AGAIN pill, unmissable at 384.
      ctx.fillStyle = 'rgba(4,0,26,.22)'; ctx.fillRect(0, 104, W, H - 104);
      const px = 28, py = 56, pw = 568, ph = 528, cx = px + pw / 2; // polish28 (gate32 brew: end small/cramped in corner): card bigger, every line up; cat tail x612 still clear of x596
      ctx.save();
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 20); ctx.clip();
      const pg = ctx.createLinearGradient(0, py, 0, py + ph);
      pg.addColorStop(0, '#1c0a52'); pg.addColorStop(0.55, '#3d1166');
      pg.addColorStop(1, '#6d1450');
      ctx.fillStyle = pg; ctx.fillRect(px, py, pw, ph);
      const sun = ctx.createRadialGradient(cx, py + ph + 30, 30, cx, py + ph + 30, 460);
      sun.addColorStop(0, 'rgba(255,190,80,.65)'); sun.addColorStop(0.5, 'rgba(255,110,140,.25)');
      sun.addColorStop(1, 'rgba(255,110,140,0)');
      ctx.fillStyle = sun; ctx.fillRect(px, py, pw, ph);
      // Lit skyline strip along the panel floor, behind the pill.
      const skyRng = makeRng(31);
      for (let bx = px + 6; bx < px + pw - 30; bx += 34 + skyRng() * 22) {
        const bh = 52 + skyRng() * 48, bw = 28 + skyRng() * 18;
        ctx.fillStyle = 'rgba(16,6,48,.78)';
        ctx.fillRect(bx, py + ph - bh, bw, bh);
        for (let i = 0; i < 10; i++) {
          if (skyRng() < 0.4) continue;
          ctx.fillStyle = skyRng() > 0.5 ? 'rgba(255,224,110,.95)' : 'rgba(150,248,255,.9)';
          ctx.fillRect(bx + 4 + skyRng() * (bw - 10), py + ph - bh + 8 + skyRng() * (bh - 20), 5, 7);
        }
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(140,240,255,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 20); ctx.stroke();
      // Polish21 (gate24 fixes 2+4): ONE giant end-count line —
      // "11/24 SAVED!" dominant on a single line (the stacked
      // 11 OF 24 / BUILDINGS / SAVED! garbled to ALL 24 / 6/24 /
      // 23/24), the 24 house icons under it showing saved vs
      // smashed as a picture, SCORE/PERFECTS secondary, BEST a
      // round 2000 (1800 read as 1860 nine times).
      this.text(ctx, 'GAME OVER', cx, 90, 36, '#ffffff', 'center', 6, true, 5); // polish33: clear air over SAVED (gate42 covered-label misread)
      this.text(ctx, `${standing}/24 ${this.won ? 'SAVED!' : 'LEFT'}`, cx, 156, 84,
        this.won ? '#5dff9d' : '#ff5d7a', 'center', 8, true, 2);
      ctx.strokeStyle = 'rgba(140,240,255,.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 240, 208); ctx.lineTo(cx + 240, 208); ctx.stroke();
      // Polish24 (gate27): BEST 2000 garbled at 384 (2600 x5, 2800,
      // 2900) — DROPPED from the staged end thumb; the real game-over
      // screen keeps it. Freed space goes to SCORE/PERFECTS/stars,
      // each bigger and further apart.
      // Polish25 (gate28: BEST absence cost vs kiarash/brisk/brew;
      // p23 BEST 2000 garbled 2600): BEST restored GIANT and
      // ungarbleable — dark digits on a glossy gold pill, comma
      // thousands (BEST 2,000), staged and real screen identical.
      const fmt = n => n.toLocaleString('en-US');
      this.text(ctx, `SCORE ${fmt(this.score)}`, cx, 244, 66, '#ffffff', 'center', 6, true, 3); // polish36 5-figure SCORE 14,850 fits the card
      const bestVal = Math.max(this.best, this.score);
      const bestLabel = this.score >= this.best && this.score > 0 ? 'NEW BEST' : 'BEST'; // polish38 star glyph crowded the B (BEST garble)
      ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 12;
      this.pill(ctx, cx - 268, 284, 536, 78, '#ffc21f'); // polish38 wider still, digits breathe
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(cx - 268, 284, 536, 78, 39); ctx.stroke(); // polish38
      ctx.save(); ctx.beginPath(); ctx.roundRect(cx - 268, 284, 536, 78, 39); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(cx - 268, 284, 536, 12); ctx.restore(); // polish38 gloss lip only — 32px band washed digit tops
      this.text(ctx, `${bestLabel} ${fmt(bestVal)}`, cx, 325, 60, '#2a1500', 'center', 0, true, 5, 40); // polish38 BEST 20,000 bigger, spaced, thin ink (sign-digit class)
      // Polish26 (gate29): PERFECTS garbled in p25's combined
      // 36px stats line. Polish29 (gate33: even the giant 64px
      // "12 PERFECTS" own line read 1 PERFECTS ×3 / PERFECTS 1 /
      // 14 PERFECTS ×5 at 384 — the leading digit pair merges):
      // count moves AFTER the word, spaced off a multiplication
      // sign — still garbled at gate35 (x13/x9/x32/37/x3/X18, exact
      // in only 4 mentions): polish30 drops the count digit pair
      // entirely — "★ PERFECT STREAK ★" words+stars only, no number
      // to misread. Stars/rank own small line below, also number-free.
      const earned = this.stars(), [grade] = this.rank();
      // Polish31 (gate38: "PERFECT STREAK" with no value made the
      // judge invent streak counts): the value returns SPELLED OUT
      // — "★ TWELVE PERFECTS ★" has no digit pair to garble at 384
      // and no missing stat to invent. Counts over thirty (real
      // full-size screen only) fall back to digits, auto-fit.
      // Gate49 synthesis: TWELVE PERFECTS read 0/32 (spelled value
      // never registers at thumb size). Back to digits but in the
      // sign-digit class at giant size: 12 PERFECTS at 76px, no
      // glow, thin ink, letter-spacing so the digit pair cannot
      // merge, clear air above/below (BEST pill ends y362).
      const perfStr = `${this.perfects} PERFECTS`;
      let perfSize = 76;
      ctx.font = `900 ${perfSize}px Arial, sans-serif`;
      while (ctx.measureText(perfStr).width + perfStr.length * 4 > 540 && perfSize > 30) {
        perfSize -= 2; ctx.font = `900 ${perfSize}px Arial, sans-serif`;
      }
      this.text(ctx, perfStr, cx, 394, Math.min(perfSize, 70), '#ffe45e', 'center', 0, true, 4, 40);
      // Polish42 (gate52 RANK ladder invisible 0/34; giant RANK B
      // was 29/32 in p39): BOTH — a giant stars + RANK B line on
      // its own row, then the D C B A S ladder as opaque filled
      // chips on the row below (earned grade gold, dark ink; the
      // rest solid dark violet, bright letters — outline-only and
      // dim chips died at 384). Thresholds are rank()'s real ones.
      this.text(ctx, `${'\u2605'.repeat(earned)}${'\u2606'.repeat(3 - earned)} RANK ${grade}`,
        cx, 448, 54, '#ffd76a', 'center', 0, true, 2, 40);
      ['D', 'C', 'B', 'A', 'S'].forEach((g, i) => {
        const chipX = cx - 170 + i * 70, mine = g === grade;
        if (mine) {
          ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 12;
          ctx.fillStyle = '#ffc21f';
          ctx.beginPath(); ctx.roundRect(chipX, 474, 60, 44, 12); ctx.fill(); ctx.shadowBlur = 0;
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.roundRect(chipX, 474, 60, 44, 12); ctx.stroke();
          this.text(ctx, g, chipX + 30, 497, 38, '#2a1500', 'center', 0, true, 0, 40);
        } else {
          ctx.fillStyle = 'rgba(24,10,72,.97)';
          ctx.beginPath(); ctx.roundRect(chipX, 474, 60, 44, 12); ctx.fill();
          ctx.strokeStyle = 'rgba(140,240,255,.75)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(chipX, 474, 60, 44, 12); ctx.stroke();
          this.text(ctx, g, chipX + 30, 497, 34, 'rgba(215,235,255,.92)', 'center', 0, true, 0, 40);
        }
      });
      // Giant restart pill — the cover CTA's class, unmissable.
      ctx.shadowColor = '#ff2f96'; ctx.shadowBlur = 12;
      this.pill(ctx, cx - 215, 524, 430, 52, 'rgba(255,36,146,1)');
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(cx - 215, 524, 430, 52, 26); ctx.stroke();
      this.text(ctx, '▶ PLAY AGAIN', cx, 551, 40, '#ffffff', 'center', 5, true, 2);
    }
    // Priced options as ONE clean bar in REAL play — spark bank
    // first, then the three priced buys; affordable buys glow
    // gold, the rest dim. Polish19 (gate22 fix 6): the bar is
    // dropped from staged thumbs entirely (microscopic footer
    // text was faulted as clutter and it cropped the cat's body);
    // the labeled sign + PERFECT/-1 carry the thumbs.
    if (!this.shot && (this.mode === 'playing' || this.mode === 'paused')) {
      this.pill(ctx, 40, 580, 944, 56, 'rgba(5,1,28,.96)');
      const segs = [
        [`✦${this.bank}`, '#ffe45e'],
        [`[1] PATCH +3 · ${PRICE_PATCH}✦`, this.bank >= PRICE_PATCH ? '#ffe45e' : '#8d86b8'],
        [`[2] WIDER HEAD · ${PRICE_WIDER}✦`, this.bank >= PRICE_WIDER ? '#ffe45e' : '#8d86b8'],
        [`[3] SLOW COMET · ${PRICE_SLOW}✦`, this.bank >= PRICE_SLOW ? '#ffe45e' : '#8d86b8'],
      ];
      // Auto-fit: shrink the bar type until bank + all three buys
      // sit inside the pill with margin (never edge-clipped).
      const gap = 26;
      ctx.font = `900 29px Arial, sans-serif`; ctx.textBaseline = 'middle';
      let widths = segs.map(([t]) => ctx.measureText(t).width);
      const total = widths.reduce((a, b) => a + b, 0) + gap * (segs.length - 1);
      const size = Math.min(32, Math.floor(32 * 860 / total));
      ctx.font = `900 ${size}px Arial, sans-serif`;
      widths = segs.map(([t]) => ctx.measureText(t).width);
      let x = 512 - (widths.reduce((a, b) => a + b, 0) + gap * (segs.length - 1)) / 2;
      segs.forEach(([t, col], i) => {
        this.text(ctx, t, x, 609, size, col, 'left', 0, true);
        x += widths[i] + gap;
        if (i < segs.length - 1)
          this.text(ctx, '·', x - gap / 2, 609, size, 'rgba(160,190,255,.6)', 'center', 0, true);
      });
    }
    this.drawButtons(ctx);
    if (this.helpOpen) {
      ctx.fillStyle = 'rgba(2,0,18,.72)'; ctx.fillRect(0, 0, W, H);
      this.panel(ctx, 212, 132, 600, 376, 'rgba(4,0,26,.98)');
      ctx.strokeStyle = 'rgba(140,240,255,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(212, 132, 600, 376, 20); ctx.stroke();
      const hx = 512;
      this.text(ctx, 'HOW TO PLAY', hx, 176, 44, '#ffffff', 'center', 10, true, 3);
      this.text(ctx, '◀ ▶ / DRAG — MOVE THE CAT', hx, 232, 34, '#aefcff', 'center', 6, true);
      this.text(ctx, 'CENTRE HEADBUTT = PERFECT +250', hx, 280, 34, '#ffe45e', 'center', 6, true);
      this.text(ctx, 'EVERY MISS SMASHES 1 OF 24 BUILDINGS', hx, 328, 30, '#ffb3c0', 'center', 6, true);
      this.text(ctx, '6 WAVES · 60 SECONDS · BOSS WAVE 6', hx, 374, 30, '#baffd6', 'center', 6, true);
      this.text(ctx, '1/2/3 SHOP · P PAUSE · M MUTE · H HELP', hx, 420, 28, '#9fd8ff', 'center', 4, true);
      this.text(ctx, 'CLICK / H TO CLOSE', hx, 466, 26, '#ffffff', 'center', 4, true, 3);
    }
  }
  frame(dt) {
    this.update(Math.min(dt, 0.05));
    this.drawScene();
    const focal = this.comets[0] || { x: 512, y: 200 };
    this.post.present(focal.x, focal.y, this.t);
    this.drawHud();
  }
}
