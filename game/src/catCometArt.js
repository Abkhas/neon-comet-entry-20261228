// Giant neon cat (the paddle) + flaming comet (the one glowing focal light).
// The forehead contact point is the mechanic: centre = perfect, edge = angled rebound.
// The cat is a FILLED character, not thin line-art: bright violet fur gradient,
// cream muzzle, pink inner ears + cheeks, filled body, paws and a curling tail,
// so it carries the cover at thumbnail size.
export const HEAD_TOP = 330; // forehead line the comet bounces on. Polish8:
// lifted so the WHOLE head (ears y252 → chin y526, bell y518) sits inside
// the sheet small-row centre crop band (y≈106–533) — gate11's play thumb
// cropped the chin/body at the band's bottom edge. Cover/end keep their
// lower framing via draw offsets in game60.js.

// Polish20 (gate23 fix 1): pose differentiates the moments —
// 'leap' (play: cat airborne mid-headbutt, paws tucked, tail
// streaming), 'brace' (late: squashed low, paws planted wide,
// ears flattened, determined brows, gritted teeth), 'celebrate'
// (end: one paw raised waving). Same cat, three silhouettes, so
// play vs late never read as "same pose, only the HUD changes".
export function drawCat(ctx, x, headHalf, t, squash = 0, blink = 0, lift = 0, dy = 0, pose = 'normal') {
  const hw = headHalf, top = HEAD_TOP + lift + squash * 10;
  const cy = top + 92;
  const ry = 104 * Math.pow(hw / 138, 0.35); // cover giant head grows taller, not just wider
  ctx.save();
  // Polish19 (gate22 fix 4): dy shifts the WHOLE cat (head, body,
  // paws, tail) so staged/cover/end framing shows the complete
  // cat in frame instead of a head cropped by the bottom bar.
  ctx.translate(x, dy);
  // Whole-cat lean per pose, pivoting at the rooftop base so the
  // crown stays under the comet contact point.
  const lean = pose === 'leap' ? -0.055 : pose === 'brace' ? 0.04 : pose === 'celebrate' ? -0.03 : 0;
  if (lean) { ctx.translate(0, 600); ctx.rotate(lean); ctx.translate(0, -600); }
  // Contact shadow / rooftop pool of light under the cat.
  const pool = ctx.createRadialGradient(0, 612, 10, 0, 612, hw * 1.7);
  pool.addColorStop(0, 'rgba(255,90,200,.42)'); pool.addColorStop(1, 'rgba(255,90,200,0)');
  ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(0, 612, hw * 1.7, 26, 0, 0, 7); ctx.fill();
  // Curling tail behind the body (thick filled stroke, pink tip): the
  // character reads as a cat in silhouette, not a floating head.
  const wag = Math.sin(t * 2.2) * 10;
  ctx.lineCap = 'round';
  // Leap: tail streams low behind the jump. Brace: tail puffs up
  // high and fat (startled). Celebrate: tail curls up tall.
  const tailTip = pose === 'leap' ? [-hw * 1.34 + wag, 548]
    : pose === 'brace' ? [-hw * 1.3 + wag, 398]
    : pose === 'celebrate' ? [-hw * 1.26 + wag, 410]
    : [-hw * 1.22 + wag, 442];
  const tailMid = pose === 'leap' ? [-hw * 1.42, 592] : [-hw * 1.38, 534];
  for (const [wdt, col] of [[42, '#37f4ff'], [32, '#8b2be2']]) {
    ctx.strokeStyle = col; ctx.lineWidth = pose === 'brace' ? wdt + 10 : wdt;
    ctx.shadowColor = col; ctx.shadowBlur = wdt > 36 ? 16 : 0;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.95, 596);
    ctx.quadraticCurveTo(tailMid[0], tailMid[1], tailTip[0], tailTip[1]);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff4fd8'; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(tailTip[0], tailTip[1] - 6, pose === 'brace' ? 24 : 19, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  // Shoulders / body: filled bright fur, cropped by the footer strip.
  // Raised with the polish8 head lift so chin meets body (no floating head).
  const body = ctx.createLinearGradient(0, 528, 0, 620);
  body.addColorStop(0, '#9b3dff'); body.addColorStop(1, '#5a1ab0');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 620, hw * 1.28, 92, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 7; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.ellipse(0, 620, hw * 1.28, 92, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.shadowBlur = 0;
  // Painted depth on the body: cool shadow down the right flank, warm
  // rim on the left, darker fur stripes — a lit form, not a flat blob.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 620, hw * 1.28, 92, 0, Math.PI, 0); ctx.clip();
  const flank = ctx.createLinearGradient(-hw * 1.28, 0, hw * 1.28, 0);
  flank.addColorStop(0, 'rgba(255,170,220,.28)'); flank.addColorStop(0.45, 'rgba(0,0,0,0)');
  flank.addColorStop(1, 'rgba(16,0,52,.55)');
  ctx.fillStyle = flank; ctx.fillRect(-hw * 1.3, 512, hw * 2.6, 110);
  ctx.strokeStyle = 'rgba(38,6,92,.65)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const sx of [-0.92, -0.72, 0.72, 0.92]) {
    ctx.beginPath(); ctx.moveTo(sx * hw, 558);
    ctx.quadraticCurveTo(sx * hw * 1.04, 584, sx * hw * 0.96, 608); ctx.stroke();
  }
  ctx.restore();
  // Cream chest patch.
  ctx.fillStyle = '#ffe9f6';
  ctx.beginPath(); ctx.ellipse(0, 620, hw * 0.52, 62, 0, Math.PI, 0); ctx.fill();
  // Front paws planted on the rooftop, toe lines inked in (just above the
  // y590 shop-pill row, so they read in the full frame).
  for (const s of [-1, 1]) {
    // Leap: both paws tucked up under the chest (airborne).
    // Brace: paws planted wide and low. Celebrate: right paw
    // raised high beside the head, waving; left paw planted.
    const raised = pose === 'celebrate' && s === 1;
    const px = raised ? hw * 1.12 : pose === 'brace' ? s * hw * 0.88
      : pose === 'leap' ? s * hw * 0.5 : s * hw * 0.66;
    const py = raised ? cy - 72 : pose === 'brace' ? 594 : pose === 'leap' ? 548 : 586;
    ctx.fillStyle = '#a64dff'; ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 5;
    ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.ellipse(px, py, raised ? 34 : 48, raised ? 44 : 23, raised ? 0.5 : 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(20,4,60,.75)'; ctx.lineWidth = 4;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      if (raised) { ctx.moveTo(px + dx * 0.7, py - 34); ctx.lineTo(px + dx * 0.7, py - 16); }
      else { ctx.moveTo(px + dx, py - 14); ctx.lineTo(px + dx, py); }
      ctx.stroke();
    }
  }
  // Ears: filled violet triangles, big pink inners (read at 192px).
  for (const s of [-1, 1]) {
    const earTipY = pose === 'brace' ? top - 44 : pose === 'leap' ? top - 66 : top - 78;
    const earTipX = pose === 'brace' ? s * hw * 1.06 : s * hw * 0.98;
    ctx.beginPath();
    ctx.moveTo(s * hw * 0.82, top + 34); ctx.lineTo(earTipX, earTipY); ctx.lineTo(s * hw * 0.34, top + 2);
    ctx.closePath();
    const ear = ctx.createLinearGradient(0, top - 78, 0, top + 34);
    ear.addColorStop(0, '#c44dff'); ear.addColorStop(1, '#7b2ff7');
    ctx.fillStyle = ear; ctx.fill();
    ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 10; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 24; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * hw * 0.72, top + 20); ctx.lineTo(s * hw * 0.85, earTipY + 30); ctx.lineTo(s * hw * 0.47, top + 4);
    ctx.closePath(); ctx.fillStyle = '#ff7ad9'; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 12; ctx.fill();
    ctx.beginPath(); // inner-ear shadow wedge = painted depth
    ctx.moveTo(s * hw * 0.72, top + 20); ctx.lineTo(s * hw * 0.85, earTipY + 30); ctx.lineTo(s * hw * 0.66, top + 6);
    ctx.closePath(); ctx.fillStyle = 'rgba(120,10,90,.45)'; ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Head: bright filled fur — warm comet light from above, violet depth below.
  const g = ctx.createLinearGradient(0, top - 10, 0, cy + 110);
  g.addColorStop(0, '#c44dff'); g.addColorStop(0.38, '#8b2be2'); g.addColorStop(1, '#5518a8');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, cy, hw, ry - squash * 8, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 10; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 26; ctx.stroke();
  ctx.shadowBlur = 0;
  // Painted rim light: a hot pink edge down the comet-facing right side
  // of the head + ear, so the silhouette separates from the dark towers.
  ctx.strokeStyle = 'rgba(255,79,216,1)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.ellipse(0, cy, hw - 3, ry - 3 - squash * 8, 0, -1.15, 0.75); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hw * (pose === 'brace' ? 1.06 : 0.98), top - (pose === 'brace' ? 44 : 78)); ctx.lineTo(hw * 0.82, top + 34); ctx.stroke();
  ctx.shadowBlur = 0;
  // Warm highlight where the comet light lands + rosy cheeks + cream muzzle:
  // filled face planes, so the head is a character, not an outline.
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, cy, hw - 4, ry - 4 - squash * 8, 0, 0, 7); ctx.clip();
  const hl = ctx.createRadialGradient(-hw * 0.3, top + 6, 8, -hw * 0.3, top + 6, hw * 1.15);
  hl.addColorStop(0, 'rgba(255,170,225,.38)'); hl.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = hl; ctx.fillRect(-hw, top - 10, hw * 2, 220);
  ctx.fillStyle = 'rgba(255,110,190,.55)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * hw * 0.62, cy + 40, 30, 17, 0, 0, 7); ctx.fill(); }
  // Painted form: cool shadow wrapping the right side of the head,
  // warm rim light on the left cheek, soft shade under the muzzle.
  const wrap = ctx.createLinearGradient(-hw, 0, hw, 0);
  wrap.addColorStop(0, 'rgba(255,190,230,.30)'); wrap.addColorStop(0.42, 'rgba(0,0,0,0)');
  wrap.addColorStop(0.78, 'rgba(24,2,72,.34)'); wrap.addColorStop(1, 'rgba(12,0,44,.62)');
  ctx.fillStyle = wrap; ctx.fillRect(-hw, top - 10, hw * 2, 230);
  ctx.fillStyle = 'rgba(30,4,80,.38)';
  ctx.beginPath(); ctx.ellipse(0, cy + 96, hw * 0.5, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe9f6';
  ctx.beginPath(); ctx.ellipse(0, cy + 52, hw * 0.44, 46, 0, 0, 7); ctx.fill();
  const muzzleShade = ctx.createLinearGradient(0, cy + 14, 0, cy + 98);
  muzzleShade.addColorStop(0, 'rgba(255,255,255,0)'); muzzleShade.addColorStop(1, 'rgba(190,120,190,.35)');
  ctx.fillStyle = muzzleShade;
  ctx.beginPath(); ctx.ellipse(0, cy + 52, hw * 0.44, 46, 0, 0, 7); ctx.fill();
  ctx.restore();
  // Cheek fur tufts: three painted points each side break the ellipse
  // silhouette so the head reads as fur, not a balloon.
  ctx.fillStyle = '#7b2ff7'; ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 5;
  ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 12;
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
    const ty = cy + 6 + i * 30;
    ctx.beginPath();
    ctx.moveTo(sd * hw * 0.9, ty - 13);
    ctx.lineTo(sd * (hw + 17 - i * 5), ty + 4);
    ctx.lineTo(sd * hw * 0.88, ty + 17);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // Forehead CENTRE marker: a gold target ring + centre dot + side ticks on
  // the sweet spot, so "centre = PERFECT" reads as a target in a still,
  // not just a stripe. Pulses gently to draw the eye.
  const pulse = 1 + Math.sin(t * 4) * 0.07;
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 5; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.ellipse(0, top + 4, 44 * pulse, 17 * pulse, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath(); ctx.ellipse(0, top + 4, 26, 8, 0, 0, 7); ctx.fill();
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 54, top + 4); ctx.lineTo(s * 72, top + 4); ctx.stroke(); }
  ctx.shadowBlur = 0;
  // Forehead stripes, thick enough to read as markings at thumbnail size.
  ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 10;
  for (const dx of [-58, 58]) { ctx.beginPath(); ctx.moveTo(dx, top + 18); ctx.lineTo(dx * 1.12, top + 48); ctx.stroke(); }
  ctx.shadowBlur = 0;
  // Expressive eyes (polish17, gate20 fix 2 — "blank glowing
  // eyes"): scaled with the head so the cover giant's face carries,
  // deep-teal iris + big dark pupil (not a pale glow), raised brow
  // arcs, inked upper lids and outer lashes. Still looking up at
  // the comet — the decision reads in the face.
  const look = Math.sin(t * 1.3) * 4;
  const fs = Math.min(1.45, Math.max(0.9, Math.sqrt(hw / 126)));
  for (const s of [-1, 1]) {
    const ex = s * hw * 0.42 + look, ey = cy - 6;
    // Raised brow arc above each eye.
    ctx.strokeStyle = '#2a0a52'; ctx.lineWidth = 8 * fs; ctx.lineCap = 'round';
    ctx.beginPath();
    if (pose === 'brace') { // determined: inner ends dropped toward the nose
      ctx.moveTo(ex - s * 28 * fs, ey - 34 * fs);
      ctx.lineTo(ex + s * 28 * fs, ey - 52 * fs);
    } else {
      const browLift = (pose === 'leap' || pose === 'celebrate') ? 10 * fs : 0;
      ctx.moveTo(ex - s * 26 * fs, ey - 42 * fs - browLift);
      ctx.quadraticCurveTo(ex, ey - 58 * fs - browLift, ex + s * 26 * fs, ey - 44 * fs - browLift);
    }
    ctx.stroke();
    ctx.fillStyle = '#f4feff'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.ellipse(ex, ey, 23 * fs, blink ? 4 : 31 * fs, 0, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    if (!blink) {
      ctx.fillStyle = '#0b6fa8'; // deep iris, not blank glow
      ctx.beginPath(); ctx.ellipse(ex, ey - 5 * fs, 14 * fs, 22 * fs, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#37c8e8';
      ctx.beginPath(); ctx.ellipse(ex, ey - 12 * fs, 10 * fs, 13 * fs, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#0a0220'; // big dark pupil
      ctx.beginPath(); ctx.ellipse(ex, ey - 8 * fs, 7.5 * fs, 17 * fs, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 5 * fs, ey - 20 * fs, 5 * fs, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 6 * fs, ey + 2 * fs, 2.6 * fs, 0, 7); ctx.fill();
    }
    // Inked upper lid + two outer lashes.
    ctx.strokeStyle = '#2a0a52'; ctx.lineWidth = 5 * fs; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(ex, ey, 23 * fs, 31 * fs, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    for (const la of [0.5, 0.95]) {
      ctx.beginPath();
      ctx.moveTo(ex + s * 21 * fs, ey - 18 * fs + la * 10 * fs);
      ctx.lineTo(ex + s * 32 * fs, ey - 26 * fs + la * 12 * fs);
      ctx.stroke();
    }
  }
  // Cheek stripes: three short painted marks each side (fur detail
  // that survives the thumb as texture, gate20 art richness).
  ctx.strokeStyle = 'rgba(38,6,92,.7)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(s * hw * 0.78, cy + 18 + i * 22);
    ctx.quadraticCurveTo(s * hw * 0.66, cy + 24 + i * 22, s * hw * 0.56, cy + 20 + i * 22);
    ctx.stroke();
  }
  // Nose + mouth inked dark on the cream muzzle, scaled with the
  // face (polish17) + one little fang for character.
  ctx.fillStyle = '#ff2f96'; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(-14 * fs, cy + 30 * fs); ctx.lineTo(14 * fs, cy + 30 * fs);
  ctx.lineTo(0, cy + 47 * fs); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath(); ctx.ellipse(-5 * fs, cy + 35 * fs, 4 * fs, 2.4 * fs, -0.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3a1160'; ctx.lineWidth = 5.5 * fs; ctx.lineCap = 'round';
  if (pose === 'brace') { // gritted teeth: white bar with inked divisions
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(-24 * fs, cy + 48 * fs, 48 * fs, 15 * fs, 6 * fs); ctx.fill();
    ctx.strokeStyle = '#3a1160'; ctx.lineWidth = 3.5 * fs;
    ctx.beginPath(); ctx.roundRect(-24 * fs, cy + 48 * fs, 48 * fs, 15 * fs, 6 * fs); ctx.stroke();
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.moveTo(dx * fs, cy + 49 * fs); ctx.lineTo(dx * fs, cy + 62 * fs); ctx.stroke();
    }
  } else if (pose === 'leap' || pose === 'celebrate') { // open delighted mouth
    ctx.fillStyle = '#5a0a3a';
    ctx.beginPath(); ctx.ellipse(0, cy + 58 * fs, 17 * fs, 13 * fs, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff7ad9';
    ctx.beginPath(); ctx.ellipse(0, cy + 64 * fs, 11 * fs, 6 * fs, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; // fang over the open mouth
    ctx.beginPath(); ctx.moveTo(8 * fs, cy + 47 * fs); ctx.lineTo(17 * fs, cy + 47 * fs);
    ctx.lineTo(12 * fs, cy + 59 * fs); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(-15 * fs, cy + 45 * fs, 15 * fs, 0.15 * Math.PI, 0.95 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(15 * fs, cy + 45 * fs, 15 * fs, 0.05 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#ffffff'; // fang
    ctx.beginPath(); ctx.moveTo(17 * fs, cy + 56 * fs); ctx.lineTo(26 * fs, cy + 56 * fs);
    ctx.lineTo(21 * fs, cy + 69 * fs); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 4;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(s * 38, cy + 32 + i * 10);
    ctx.quadraticCurveTo(s * hw * 0.82, cy + 20 + i * 15, s * hw * 1.14, cy + 10 + i * 18);
    ctx.stroke();
  }
  // Collar band + bell.
  ctx.strokeStyle = '#ff2f96'; ctx.lineWidth = 12; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.ellipse(0, cy + 80, hw * 0.58, 30, 0, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(0, cy + 96, 16, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, cy + 102); ctx.lineTo(10, cy + 102); ctx.stroke();
  ctx.restore();
}

export function drawComet(ctx, c, t) {
  // Curved dotted trail behind + predicted arc ahead: the verb reads in a still.
  // Polish22 (gate25 kiarash verbatim: "the comet is the same
  // yellow glow as the cat, so the hazard reads less instantly"):
  // regular comets are ICE — white-cyan core, blue shell — against
  // the warm pink/violet cat and gold target ring; only the boss
  // MOTHER COMET keeps the orange/red fire palette.
  const ice = !c.boss;
  const P = ice
    ? { streakA: '#ffffff', streakB: 'rgba(110,225,255,.8)', glow: '#37c8ff',
        half: ['#ffffff', '#c8f6ff', '#37c8ff'], flame: i => `rgba(140,235,255,${0.75 - i * 0.13})`,
        flameEnd: 'rgba(0,90,255,0)', trail: '#e8fbff',
        core: ['#ffffff', '#c8f6ff', '#37c8ff', 'rgba(0,90,255,0)'] }
    : { streakA: '#fff6cf', streakB: 'rgba(255,176,42,.75)', glow: '#ffb02a',
        half: ['#ffffff', '#ffe45e', '#ff8a2a'], flame: i => `rgba(255,${190 - i * 28},60,${0.75 - i * 0.13})`,
        flameEnd: 'rgba(255,60,120,0)', trail: '#ffe9a8',
        core: ['#ffffff', '#ffe45e', '#ff8a2a', 'rgba(255,47,150,0)'] };
  ctx.save();
  // Polish20 (gate23 fix 1): long motion streaks opposite the
  // velocity on flagged comets — incoming hazards read as fast
  // falling objects in a still, not parked orbs.
  if (c.streak) {
    const a = Math.atan2(c.vy, c.vx), px = -Math.sin(a), py = Math.cos(a);
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const off = i * c.r * 0.42, len = (120 - Math.abs(i) * 26) * (c.r / 44);
      const sx = c.x + px * off - Math.cos(a) * c.r * 0.7;
      const sy = c.y + py * off - Math.sin(a) * c.r * 0.7;
      ctx.strokeStyle = i === 0 ? P.streakA : P.streakB;
      ctx.lineWidth = i === 0 ? 7 : 5;
      ctx.shadowColor = P.glow; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx - Math.cos(a) * len, sy - Math.sin(a) * len); ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  // Polish20: split halves flying apart from a headbutted comet —
  // two jagged half-cores arcing up-left / up-right with streaks
  // back to the impact, so the split is an event, not a crack.
  if (c.halves) {
    for (const sd of [-1, 1]) {
      const hx = c.x + sd * c.halves, hy = c.y - c.r * 0.72;
      const hr = c.r * (sd < 0 ? 0.54 : 0.48);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = P.trail; ctx.lineWidth = 5 - i;
        ctx.shadowColor = P.glow; ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(hx - sd * hr * 0.4, hy + hr * 0.5 + i * 9);
        ctx.lineTo(c.x + sd * c.r * 0.25, c.y - c.r * 0.1 + i * 9);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      const hg = ctx.createRadialGradient(hx - 5, hy - 6, 2, hx, hy, hr + 10);
      hg.addColorStop(0, P.half[0]); hg.addColorStop(0.4, P.half[1]);
      hg.addColorStop(0.75, P.half[2]); hg.addColorStop(1, P.flameEnd);
      ctx.fillStyle = hg; ctx.shadowColor = P.half[2]; ctx.shadowBlur = 30;
      // True half-disc: sampled outer arc (away from the core)
      // closed by a jagged broken chord facing the core.
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const a = -Math.PI / 2 + (i / 12) * Math.PI; // top -> bottom
        const px2 = hx + sd * Math.cos(a) * hr, py2 = hy + Math.sin(a) * hr;
        i ? ctx.lineTo(px2, py2) : ctx.moveTo(px2, py2);
      }
      ctx.lineTo(hx - sd * hr * 0.28, hy + hr * 0.45);
      ctx.lineTo(hx + sd * hr * 0.12, hy);
      ctx.lineTo(hx - sd * hr * 0.28, hy - hr * 0.45);
      ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(46,4,40,.92)'; ctx.lineWidth = Math.max(4, hr * 0.15);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hx, hy + hr);
      ctx.lineTo(hx - sd * hr * 0.28, hy + hr * 0.45);
      ctx.lineTo(hx + sd * hr * 0.12, hy);
      ctx.lineTo(hx - sd * hr * 0.28, hy - hr * 0.45);
      ctx.lineTo(hx, hy - hr);
      ctx.stroke();
    }
  }
  // Dotted trail scales with the comet: the big cover comet leaves a
  // fat dotted arc aimed back at the forehead it just bounced off.
  // Predicted trajectory ahead: thick cyan dots ending in an arrowhead, so
  // where the comet is GOING (onto the centre marker, or onto a roof) is
  // unmistakable in a still.
  // Polish12 (gate15 fix 1): the arc shows BOTH ways — a falling comet's
  // path onto its target building, and a just-headbutted comet's rebound
  // arc away from the crown (vy<0 while still low, or flagged showArc) —
  // so contact → trajectory reads in a still, not just the ball.
  // Polish13 (gate16 fix 2): cover comet carries noArc — the dashed
  // forward arc + arrowhead competed with title/CTA at 384px; the
  // dotted trail INTO the crown ring still shows the contact verb.
  if (!c.noArc && (c.vy > 0 || c.showArc || (c.vy < 0 && c.y > HEAD_TOP - 190))) {
  // Polish21 (gate23c fix 4): the arc is the middle link of the
  // cat -> comet -> building chain — fat white-cyan dots with a
  // dark under-stroke so the path survives at 192, ending in a
  // big arrowhead on the threatened roof (highlighted in
  // game60.js drawTargetHighlights).
  ctx.lineCap = 'round';
  let ex = c.x, ey = c.y, pvx = c.vx, pvy = c.vy;
  for (const [wdt, col] of [[19, 'rgba(4,20,50,.65)'], [13, 'rgba(190,252,255,.98)']]) {
  ctx.setLineDash([2, 19]); ctx.strokeStyle = col; ctx.lineWidth = wdt;
  ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 8;
  ctx.beginPath();
  ex = c.x; ey = c.y; pvx = c.vx; pvy = c.vy;
  for (let i = 0; i <= 16; i++) {
    const dt = i * 0.06, px = c.x + c.vx * dt, py = c.y + c.vy * dt + 260 * dt * dt;
    // Falling clear of the cat: run the arc all the way onto the roof it
    // will smash; falling at the cat: stop at the forehead line.
    if (py > (c.arcFloor ?? (c.targetRoof && c.vy > 0 ? 548 : HEAD_TOP + 30))) break;
    if (px < 8 || px > 1016 || py < 36) break;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    ex = px; ey = py; pvx = c.vx; pvy = c.vy + 520 * dt;
  }
  ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
  }
  const aa = Math.atan2(pvy, pvx);
  ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(ex + Math.cos(aa) * 34, ey + Math.sin(aa) * 34);
  ctx.lineTo(ex + Math.cos(aa + 2.5) * 25, ey + Math.sin(aa + 2.5) * 25);
  ctx.lineTo(ex + Math.cos(aa - 2.5) * 25, ey + Math.sin(aa - 2.5) * 25);
  ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  }
  // Flame tail opposite velocity, scaled to the comet's radius.
  const ang = Math.atan2(c.vy, c.vx), fs = c.r / 46;
  for (let i = 0; i < 5; i++) {
    const d = (26 + i * 17 + Math.sin(t * 22 + i * 2) * 5) * fs;
    const fx = c.x - Math.cos(ang) * d, fy = c.y - Math.sin(ang) * d;
    const r = (30 - i * 5) * fs;
    const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, r);
    fg.addColorStop(0, P.flame(i));
    fg.addColorStop(1, P.flameEnd);
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, r, 0, 7); ctx.fill();
  }
  // Dotted trail OVER the flame tail (polish8 eye: flame swallowed it):
  // dark under-stroke + cream-gold fat dots pop against the purple towers
  // at 384px, and the per-comet trail floor lets staged trails run all
  // the way INTO the crown ring they just struck.
  ctx.lineCap = 'round'; ctx.setLineDash([1, 20]);
  // Hazard comets (late wave) leave a fatter, whiter dotted trail so
  // their fall path reads at thumb size, not just their cores.
  const trailW = Math.max(10, c.r * 0.30) * (c.hazard ? 1.4 : 1);
  for (const [wdt, col] of [[trailW + 8, 'rgba(46,8,40,.55)'],
                            [trailW, c.hazard && !ice ? '#fff6cf' : P.trail]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wdt;
    ctx.shadowColor = P.glow; ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const dt = i * 0.055, px = c.x - c.vx * dt, py = c.y - c.vy * dt + 260 * dt * dt;
      if (py > (c.trailFloor ?? HEAD_TOP - 6)) break; // never across the face
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]); ctx.shadowBlur = 0;
  // Core: white-hot centre, orange shell, pink rim — the one glowing focal.
  const core = ctx.createRadialGradient(c.x - 8, c.y - 10, 3, c.x, c.y, c.r + 16);
  core.addColorStop(0, P.core[0]); core.addColorStop(0.35, P.core[1]);
  core.addColorStop(0.68, P.core[2]); core.addColorStop(1, P.core[3]);
  ctx.fillStyle = core; ctx.shadowColor = P.core[2]; ctx.shadowBlur = 42 + c.r * 0.35;
  ctx.beginPath(); ctx.arc(c.x, c.y, c.r + 14, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(c.x - 6, c.y - 8, 11, 0, 7); ctx.fill();
  // Splitting crack (polish18, gate21 fix 3): a headbutted comet
  // visibly SPLITS on the crown — jagged dark crack with a hot
  // white edge across the core, so the contact moment reads at
  // 384 instead of a plain glowing orb near the cat.
  if (c.split) {
    const pts = [[-0.18, -0.78], [0.10, -0.42], [-0.14, -0.08], [0.16, 0.28], [-0.06, 0.80]];
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [wdt, col, dx] of [[Math.max(7, c.r * 0.16), 'rgba(46,4,40,.92)', 0],
                                  [Math.max(3, c.r * 0.06), '#ffffff', c.r * 0.07]]) {
      ctx.strokeStyle = col; ctx.lineWidth = wdt;
      ctx.shadowColor = P.glow; ctx.shadowBlur = 12;
      ctx.beginPath();
      pts.forEach(([px, py], i) => i
        ? ctx.lineTo(c.x + px * c.r + dx, c.y + py * c.r)
        : ctx.moveTo(c.x + px * c.r + dx, c.y + py * c.r));
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  // Hazard ring (polish10, gate13 fix 2): ONLY flagged late-wave
  // comets get it — a hot-pink dashed danger ring with four outward
  // ticks, clearly distinct from the gold CENTRE ellipse on the
  // forehead (round + pink + ticks vs flat + gold), so the boss and
  // both falling regulars read as threats in the 256px thumb where
  // the plain orange balls read as decoration. Ordinary comets keep
  // no ring (polish6 clutter call still stands for them).
  if (c.hazard) {
    const rr = c.r + 17;
    ctx.strokeStyle = '#ff2f6d'; ctx.lineWidth = c.boss ? 12 : 8; ctx.lineCap = 'round';
    ctx.setLineDash([16, 11]); ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(c.x, c.y, rr, t * 1.8, t * 1.8 + 7); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * (rr + 4), c.y + Math.sin(a) * (rr + 4));
      ctx.lineTo(c.x + Math.cos(a) * (rr + (c.boss ? 24 : 18)), c.y + Math.sin(a) * (rr + (c.boss ? 24 : 18)));
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

export function drawStarburst(ctx, x, y, t, big = false) {
  ctx.save(); ctx.translate(x, y);
  // Mid-headbutt impact ring on the crown: an expanding gold shockwave
  // ellipse at the contact point, readable in a still frame.
  const ringR = (big ? 94 : 64) * (1 + Math.sin(t * 6) * 0.06);
  ctx.strokeStyle = 'rgba(255,228,94,.9)'; ctx.lineWidth = 7;
  ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.ellipse(0, 0, ringR, ringR * 0.42, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, ringR * 0.68, ringR * 0.29, 0, 0, 7); ctx.stroke();
  // Short ticks OUTSIDE the ring only — long rays through the CENTRE ring
  // read as a gold scribble over the crown at sheet size (polish8 eye).
  ctx.strokeStyle = '#ffe45e'; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 18; ctx.lineCap = 'round';
  const n = 8, R = big ? 108 : 78;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + t * 0.7, r1 = R * 0.68, r2 = R * (i % 2 ? 0.86 : 1);
    ctx.lineWidth = i % 2 ? 4 : 6;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
  }
  ctx.restore();
}

export function drawSpark(ctx, s, t) {
  const pulse = 1 + Math.sin(t * 5 + s.phase) * 0.18;
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(pulse, pulse);
  // Halo first: spark pickups must read as collectibles at thumbnail size.
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  halo.addColorStop(0, 'rgba(255,228,94,.55)'); halo.addColorStop(1, 'rgba(255,228,94,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill();
  ctx.rotate(t * 1.6 + s.phase);
  ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 16;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = i % 2 ? 7 : 18;
    i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
