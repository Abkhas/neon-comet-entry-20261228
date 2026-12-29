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
  const lean = pose === 'leap' ? -0.085 : pose === 'brace' ? 0.04 : pose === 'celebrate' ? -0.03 : 0;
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
      : pose === 'leap' ? s * hw * 0.8 : s * hw * 0.66;
    const py = raised ? cy - 72 : pose === 'brace' ? 594 : pose === 'leap' ? 578 : 586;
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
    // Polish26 (gate29 snow "face is blobby"): thick DARK ink
    // outline first, cyan rim inside it, glow blur cut — a crisp
    // cartoon silhouette at 384 instead of a soft neon blob.
    ctx.strokeStyle = '#160338'; ctx.lineWidth = 13; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 5; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 8; ctx.stroke();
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
  ctx.strokeStyle = '#160338'; ctx.lineWidth = 14; ctx.stroke();
  ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 5; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 8; ctx.stroke();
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
  // Inked muzzle edge: face planes separate at thumb size.
  ctx.strokeStyle = 'rgba(22,3,56,.85)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, cy + 52, hw * 0.44, 46, 0, 0, 7); ctx.stroke();
  // Cheek fur tufts: three painted points each side break the ellipse
  // silhouette so the head reads as fur, not a balloon.
  ctx.fillStyle = '#7b2ff7'; ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 5;
  ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 6;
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
  const fs = Math.min(1.62, Math.max(1.0, Math.sqrt(hw / 108))); // polish26: features bigger vs head (blobby fix)
  for (const s of [-1, 1]) {
    const ex = s * hw * 0.42 + look, ey = cy - 6;
    // Raised brow arc above each eye.
    ctx.strokeStyle = '#160338'; ctx.lineWidth = 10 * fs; ctx.lineCap = 'round';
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
    ctx.fillStyle = '#f4feff'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.ellipse(ex, ey, 27 * fs, blink ? 4 : 36 * fs, 0, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#160338'; ctx.lineWidth = 5 * fs;
    ctx.beginPath(); ctx.ellipse(ex, ey, 27 * fs, blink ? 4 : 36 * fs, 0, 0, 7); ctx.stroke();
    if (!blink) {
      ctx.fillStyle = '#0b6fa8'; // deep iris, not blank glow
      ctx.beginPath(); ctx.ellipse(ex, ey - 5 * fs, 17 * fs, 26 * fs, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#37c8e8';
      ctx.beginPath(); ctx.ellipse(ex, ey - 13 * fs, 12 * fs, 15 * fs, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#0a0220'; // big dark pupil
      ctx.beginPath(); ctx.ellipse(ex, ey - 8 * fs, 9 * fs, 20 * fs, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 5 * fs, ey - 20 * fs, 5 * fs, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 6 * fs, ey + 2 * fs, 2.6 * fs, 0, 7); ctx.fill();
    }
    // Inked upper lid + two outer lashes.
    ctx.strokeStyle = '#2a0a52'; ctx.lineWidth = 5 * fs; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(ex, ey, 27 * fs, 36 * fs, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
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
  ctx.fillStyle = '#ff2f96'; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(-17 * fs, cy + 28 * fs); ctx.lineTo(17 * fs, cy + 28 * fs);
  ctx.lineTo(0, cy + 48 * fs); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#160338'; ctx.lineWidth = 4 * fs; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-17 * fs, cy + 28 * fs); ctx.lineTo(17 * fs, cy + 28 * fs);
  ctx.lineTo(0, cy + 48 * fs); ctx.closePath(); ctx.stroke();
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
  for (const [wdt, col] of [[6.5, 'rgba(22,3,56,.85)'], [4, 'rgba(255,255,255,.98)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(s * 38, cy + 32 + i * 10);
      ctx.quadraticCurveTo(s * hw * 0.82, cy + 20 + i * 15, s * hw * 1.14, cy + 10 + i * 18);
      ctx.stroke();
    }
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
  // Polish23 (gate26): the polish22 ICE comet + jagged split crack
  // read as "a crude jagged lightning bolt ... unfinished art"
  // (mei2) and the hazard was invisible in the thumbs. Revert to a
  // WARM comet, separated from the pink/violet cat by a THICK DARK
  // OUTLINE and a big WHITE CORE, and split it into two SMOOTH
  // halves with a clean curved gap — no crack, no lightning.
  // Boss burns deeper red-orange; regulars orange-gold.
  const P = c.boss
    ? { glow:'#ff5a2a', shell:['#fff3cf','#ff9a2a','#f04e12','#c22e08'],
        flame:i=>`rgba(255,${150-i*24},50,${0.8-i*0.14})`, flameEnd:'rgba(232,58,26,0)',
        streakA:'#ffffff', streakB:'rgba(255,150,70,.85)', trail:'#fff3cf' }
    : { glow:'#ffb02a', shell:['#fff3cf','#ffb02a','#ff7a1a','#d63c0a'],
        flame:i=>`rgba(255,${190-i*28},60,${0.8-i*0.14})`, flameEnd:'rgba(255,110,26,0)',
        streakA:'#ffffff', streakB:'rgba(255,190,80,.85)', trail:'#fff3cf' };
  const INK = '#2a0518';
  const outlineW = Math.max(6, c.r * 0.10);
  ctx.save();
  // Motion streaks opposite velocity on flagged comets.
  if (c.streak) {
    const a = Math.atan2(c.vy, c.vx), px = -Math.sin(a), py = Math.cos(a);
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const off = i * c.r * 0.42, len = (130 - Math.abs(i) * 26) * (c.r / 44);
      const sx = c.x + px * off - Math.cos(a) * c.r * 0.75;
      const sy = c.y + py * off - Math.sin(a) * c.r * 0.75;
      ctx.strokeStyle = i === 0 ? P.streakA : P.streakB;
      ctx.lineWidth = i === 0 ? 8 : 6;
      ctx.shadowColor = P.glow; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx - Math.cos(a) * len, sy - Math.sin(a) * len); ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  // One smooth half-disc: sampled outer arc closed by a smooth
  // curved inner edge (quadratic bulge). Used for the split core
  // and for the flying halves — the split is two clean halves
  // parting, never a jagged crack.
  const halfPath = (cx, cy, r, sd) => {
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const a = -Math.PI / 2 + (i / 20) * Math.PI;
      const hx = cx + sd * Math.cos(a) * r, hy = cy + Math.sin(a) * r;
      i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy);
    }
    ctx.quadraticCurveTo(cx + sd * r * 0.30, cy, cx, cy - r);
    ctx.closePath();
  };
  const paintHalf = (cx, cy, r, sd) => {
    // Halves tilt apart as they part — a splitting fireball in
    // motion, not a static coin with a slit.
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(sd * 0.08);
    const g = ctx.createRadialGradient(-sd * r * 0.2, -r * 0.35, 2, 0, 0, r * 1.05);
    g.addColorStop(0, P.shell[0]); g.addColorStop(0.3, P.shell[1]);
    g.addColorStop(0.62, P.shell[2]); g.addColorStop(1, P.shell[3]);
    ctx.fillStyle = g; ctx.shadowColor = P.glow; ctx.shadowBlur = 26;
    halfPath(0, 0, r, sd); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(6, r * 0.11); ctx.lineJoin = 'round';
    halfPath(0, 0, r, sd); ctx.stroke();
    // Polish26 (gate29 snow "comet reads like a yellow onion"):
    // NO concentric white core / onion rings. Asymmetric rocky
    // craters + one small offset hot spot = a burning rock.
    ctx.save(); halfPath(0, 0, r, sd); ctx.clip();
    for (const [ox, oy, orr] of [[0.55, -0.30, 0.13], [0.28, 0.38, 0.10], [0.72, 0.22, 0.07], [0.40, -0.62, 0.06]]) {
      ctx.fillStyle = 'rgba(120,32,2,.5)';
      ctx.beginPath(); ctx.ellipse(sd * r * ox, r * oy, r * orr, r * orr * 0.78, sd * 0.6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath(); ctx.ellipse(sd * r * 0.34, -r * 0.52, r * 0.17, r * 0.11, sd * -0.5, 0, 7); ctx.fill();
    if (c.coverGloss) {
      // Polish31 (cover only): molten cut face glowing along the
      // inner edge + sphere terminator shading + a big soft
      // specular — a finished 3D fireball half, not a flat disc.
      // Play/late/end comets (no flag) paint byte-identically.
      const molten = ctx.createLinearGradient(sd < 0 ? -r * 0.34 : r * 0.34, 0, 0, 0);
      molten.addColorStop(0, 'rgba(255,140,30,0)');
      molten.addColorStop(0.72, 'rgba(255,190,60,.85)');
      molten.addColorStop(1, 'rgba(255,252,230,.88)');
      ctx.fillStyle = molten;
      ctx.fillRect(sd < 0 ? -r * 0.34 : 0, -r, r * 0.34, r * 2);
      const term = ctx.createLinearGradient(0, -r * 0.2, sd * r * 0.5, r);
      term.addColorStop(0, 'rgba(90,10,0,0)');
      term.addColorStop(1, 'rgba(90,10,0,.42)');
      ctx.fillStyle = term; ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.ellipse(sd * r * 0.42, -r * 0.58, r * 0.30, r * 0.15, sd * -0.55, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.ellipse(sd * r * 0.36, -r * 0.60, r * 0.13, r * 0.07, sd * -0.55, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (c.coverGloss) { // hot rim light on the outer arc
      ctx.strokeStyle = 'rgba(255,220,150,.9)'; ctx.lineWidth = Math.max(3, r * 0.045);
      ctx.lineCap = 'round'; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, r - ctx.lineWidth, sd < 0 ? Math.PI * 0.72 : -Math.PI * 0.28,
        sd < 0 ? Math.PI * 1.28 : Math.PI * 0.28);
      ctx.stroke(); ctx.shadowBlur = 0;
    }
    ctx.restore();
  };
  // Flying split halves arcing up-left / up-right from the impact.
  if (c.halves) {
    for (const sd of [-1, 1]) {
      const hx = c.x + sd * c.halves, hy = c.y - c.r * 0.78;
      const hr = c.r * (sd < 0 ? 0.56 : 0.50);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = P.trail; ctx.lineWidth = 6 - i;
        ctx.shadowColor = P.glow; ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(hx - sd * hr * 0.4, hy + hr * 0.55 + i * 10);
        ctx.quadraticCurveTo(c.x + sd * c.r * 0.55, c.y - c.r * 0.35 + i * 10,
          c.x + sd * c.r * 0.2, c.y - c.r * 0.05 + i * 10);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      paintHalf(hx, hy, hr, sd);
    }
  }
  // Predicted trajectory arc: THICK white dots on a dark
  // under-stroke + big arrowhead (gate26: hazard/action chain
  // must survive the 384 thumb). Falling comets arc onto the
  // roof they threaten; headbutted comets show the rebound.
  if (!c.noArc && (c.vy > 0 || c.showArc || (c.vy < 0 && c.y > HEAD_TOP - 190))) {
    ctx.lineCap = 'round';
    let ex = c.x, ey = c.y, pvx = c.vx, pvy = c.vy;
    for (const [wdt, col] of [[27, 'rgba(20,2,24,.72)'], [18, 'rgba(255,255,255,.98)']]) {
      ctx.setLineDash([2, 25]); ctx.strokeStyle = col; ctx.lineWidth = wdt;
      ctx.shadowColor = P.glow; ctx.shadowBlur = 8;
      ctx.beginPath();
      ex = c.x; ey = c.y; pvx = c.vx; pvy = c.vy;
      for (let i = 0; i <= 16; i++) {
        const dt = i * 0.06, px = c.x + c.vx * dt, py = c.y + c.vy * dt + 260 * dt * dt;
        if (py > (c.arcFloor ?? (c.targetRoof && c.vy > 0 ? 548 : HEAD_TOP + 30))) break;
        if (px < 8 || px > 1016 || py < 36) break;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        ex = px; ey = py; pvx = c.vx; pvy = c.vy + 520 * dt;
      }
      ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
    }
    const aa = Math.atan2(pvy, pvx);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.shadowColor = P.glow; ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(aa) * 44, ey + Math.sin(aa) * 44);
    ctx.lineTo(ex + Math.cos(aa + 2.5) * 33, ey + Math.sin(aa + 2.5) * 33);
    ctx.lineTo(ex + Math.cos(aa - 2.5) * 33, ey + Math.sin(aa - 2.5) * 33);
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
  }
  // Flame tail opposite velocity, scaled to radius.
  const ang = Math.atan2(c.vy, c.vx), fs = c.r / 46;
  for (let i = 0; i < 5; i++) {
    const d = (28 + i * 18 + Math.sin(t * 22 + i * 2) * 5) * fs;
    const fx = c.x - Math.cos(ang) * d, fy = c.y - Math.sin(ang) * d;
    const r = (32 - i * 5) * fs;
    const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, r);
    fg.addColorStop(0, P.flame(i)); fg.addColorStop(1, P.flameEnd);
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, r, 0, 7); ctx.fill();
  }
  // Fat dotted trail over the flame, dark under-stroke.
  ctx.lineCap = 'round'; ctx.setLineDash([1, c.coverGloss ? 34 : 22]);
  const trailW = Math.max(15, c.r * (c.coverGloss ? 0.20 : 0.38)) * (c.hazard ? 1.35 : 1); // polish31: cover trail is a dotted rebound path, not a stick
  for (const [wdt, col] of [[trailW + 9, 'rgba(42,5,24,.6)'], [trailW, P.trail]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wdt;
    ctx.shadowColor = P.glow; ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const dt = i * 0.055, px = c.x - c.vx * dt, py = c.y - c.vy * dt + 260 * dt * dt;
      if (py > (c.trailFloor ?? HEAD_TOP - 6)) break;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]); ctx.shadowBlur = 0;
  // Outer glow halo (behind the solid outlined core).
  const halo = ctx.createRadialGradient(c.x, c.y, c.r * 0.5, c.x, c.y, c.r * 1.55);
  halo.addColorStop(0, c.boss ? 'rgba(255,90,42,.5)' : 'rgba(255,176,42,.5)');
  halo.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 1.55, 0, 7); ctx.fill();
  if (c.split) {
    // Two smooth halves parting on the crown: ball silhouette
    // kept, clean curved gap between them, ONE white core cut
    // by the gap, flame glow inside the split.
    // Polish26 de-onion: halves part WIDER with live flame
    // tongues licking up out of the gap — a splitting fireball,
    // not concentric onion layers (white core + S-band deleted).
    const gap = c.r * 0.20;
    // Polish31: cover split axis tilts diagonal along the rebound
    // (halves part NW/SE, gap running NE) so it reads as a fireball
    // bursting apart in motion, not two vertical halves parked
    // over the cat's face. Other comets keep the upright split.
    ctx.save();
    if (c.coverGloss) { ctx.translate(c.x, c.y); ctx.rotate(-0.42); ctx.translate(-c.x, -c.y); }
    paintHalf(c.x - gap, c.y - c.r * 0.08, c.r, -1);
    paintHalf(c.x + gap, c.y + c.r * 0.08, c.r, 1);
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const fy = c.y - c.r * 0.72 + i * c.r * 0.36;
      const sway = Math.sin(t * 18 + i * 2.1) * c.r * 0.10;
      ctx.strokeStyle = i % 2 ? '#ff8a2a' : '#fff3cf';
      ctx.lineWidth = c.r * (0.13 - Math.abs(i - 2) * 0.02);
      ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(c.x + sway * 0.4, fy + c.r * 0.22);
      ctx.quadraticCurveTo(c.x + sway, fy, c.x + sway * 1.6, fy - c.r * 0.30);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.restore();
  } else {
    const core = ctx.createRadialGradient(c.x - c.r * 0.25, c.y - c.r * 0.3, 2, c.x, c.y, c.r * 1.02);
    core.addColorStop(0, P.shell[0]); core.addColorStop(0.38, P.shell[1]);
    core.addColorStop(0.72, P.shell[2]); core.addColorStop(1, P.shell[3]);
    ctx.fillStyle = core; ctx.shadowColor = P.glow; ctx.shadowBlur = 30;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = INK; ctx.lineWidth = outlineW;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.stroke();
    // Polish26 de-onion (regulars/boss too): asymmetric craters +
    // one small offset hot spot, no concentric white core.
    ctx.save(); ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.clip();
    for (const [ox, oy, orr] of [[-0.45, 0.34, 0.13], [0.40, 0.45, 0.10], [0.55, -0.26, 0.08], [-0.10, -0.58, 0.06]]) {
      ctx.fillStyle = 'rgba(120,32,2,.5)';
      ctx.beginPath(); ctx.ellipse(c.x + c.r * ox, c.y + c.r * oy, c.r * orr, c.r * orr * 0.78, 0.6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath(); ctx.ellipse(c.x - c.r * 0.34, c.y - c.r * 0.42, c.r * 0.19, c.r * 0.12, -0.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  // Hazard ring on flagged late-wave comets (boss + regulars).
  if (c.hazard) {
    const rr = c.r + 19;
    ctx.strokeStyle = '#ff2f6d'; ctx.lineWidth = c.boss ? 13 : 10; ctx.lineCap = 'round';
    ctx.setLineDash([18, 12]); ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(c.x, c.y, rr, t * 1.8, t * 1.8 + 7); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * (rr + 4), c.y + Math.sin(a) * (rr + 4));
      ctx.lineTo(c.x + Math.cos(a) * (rr + (c.boss ? 26 : 20)), c.y + Math.sin(a) * (rr + (c.boss ? 26 : 20)));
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
  const ringR = (big ? 116 : 64) * (1 + Math.sin(t * 6) * 0.06); // polish42 impact frame
  ctx.strokeStyle = 'rgba(255,228,94,.9)'; ctx.lineWidth = 7;
  ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.ellipse(0, 0, ringR, ringR * 0.42, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, ringR * 0.68, ringR * 0.29, 0, 0, 7); ctx.stroke();
  // Short ticks OUTSIDE the ring only — long rays through the CENTRE ring
  // read as a gold scribble over the crown at sheet size (polish8 eye).
  ctx.strokeStyle = '#ffe45e'; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 18; ctx.lineCap = 'round';
  const n = 10, R = big ? 140 : 78; // polish42 starburst at contact
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + t * 0.7, r1 = R * 0.68, r2 = R * (i % 2 ? 0.86 : 1);
    ctx.lineWidth = i % 2 ? 5 : 8; // polish42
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
