// CHARGE SHATTER art: a FULL-BODY cat acting in a lit scene (mid-leap,
// crouched charging, celebrating), a giant faced cracking MOTHER
// COMET boss, collectible shards, the hold-charge ring and the impact
// shockwave. All canvas code, volumetric gradients + warm comet
// key-light + teal rim so the character reads rendered, not flat.
export const ROOF_Y = 566; // foreground rooftop plane the cat stands on
const INK = '#160338';

// Head centre / radius per pose (local units, facing +x, scale 1).
// game60 uses this for forehead contact so art and physics agree.
export function catHead(pose) {
  if (pose === 'crouch') return { x: 118, y: -40, r: 86 };
  if (pose === 'celebrate') return { x: 100, y: -108, r: 88 };
  return { x: 126, y: -78, r: 90 }; // leap / run
}

function limb(ctx, pts, w, fur, pawAtEnd = true) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, col] of [[w + 13, INK], [w, fur]]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); ctx.stroke();
  }
  if (pawAtEnd) {
    const [px, py] = pts[pts.length - 1];
    ctx.fillStyle = '#ffe9f6'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(px + 8, py + 4, 27, 17, 0.15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7ad9';
    for (const dx of [-9, 4, 17]) { ctx.beginPath(); ctx.ellipse(px + dx, py + 9, 5.5, 4.5, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(22,3,56,.8)'; ctx.lineWidth = 3.5;
    for (const dx of [-2, 11]) { ctx.beginPath(); ctx.moveTo(px + dx, py - 6); ctx.lineTo(px + dx, py + 4); ctx.stroke(); }
  }
}

export function drawLeapCat(ctx, o) {
  const { x, y, scale = 1, pose = 'leap', t = 0, facing = 1, headScale = 1, gloss = 0 } = o;
  const head = catHead(pose);
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * scale, scale);
  const tilt = pose === 'leap' ? -0.30 : pose === 'crouch' ? 0.10 : pose === 'celebrate' ? -0.16 : -0.04;
  ctx.rotate(tilt);
  const wag = Math.sin(t * 2.4) * 9;
  // ---- tail streaming behind (thick, striped, pink tip) ----
  const tailTip = pose === 'crouch' ? [-268 + wag, -118] : pose === 'celebrate' ? [-238 + wag, -150] : [-318 + wag, -34];
  const tailMid = pose === 'crouch' ? [-252, -18] : [-286, 44];
  ctx.lineCap = 'round';
  for (const [lw, col] of [[52, INK], [40, '#37f4ff'], [30, '#8b2be2']]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw;
    ctx.shadowColor = col; ctx.shadowBlur = lw === 40 ? 14 : 0;
    ctx.beginPath(); ctx.moveTo(-138, 6);
    ctx.quadraticCurveTo(tailMid[0], tailMid[1], tailTip[0], tailTip[1]); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(38,6,92,.75)'; ctx.lineWidth = 9;
  for (const f of [0.42, 0.62, 0.82]) {
    const tx = -138 + (tailTip[0] + 138) * f, ty = 6 + (tailTip[1] - 6) * f + Math.sin(f * 3.1) * 16;
    ctx.beginPath(); ctx.moveTo(tx - 8, ty - 15); ctx.lineTo(tx + 10, ty + 13); ctx.stroke();
  }
  ctx.fillStyle = '#ff4fd8'; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(tailTip[0], tailTip[1], 21, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  // ---- far legs (darker, behind body) ----
  const trot = Math.sin(t * 11) * 26;
  if (pose === 'leap') {
    limb(ctx, [[-96, 44], [-196, 86], [-268, 62]], 41, '#5a1ab0'); // hind extended back
    limb(ctx, [[66, 52], [104, 116], [76, 158]], 37, '#5a1ab0'); // front tucked
  } else if (pose === 'crouch') {
    limb(ctx, [[-92, 52], [-168, 92], [-118, 128]], 43, '#5a1ab0'); // hind folded, paw planted
    limb(ctx, [[58, 58], [66, 112], [92, 130]], 37, '#5a1ab0');
  } else if (pose === 'celebrate') {
    limb(ctx, [[-88, 50], [-150, 104], [-104, 140]], 43, '#5a1ab0');
    limb(ctx, [[52, 58], [58, 116], [84, 136]], 37, '#5a1ab0');
  } else { // run / slide trot
    limb(ctx, [[-92, 48], [-128 + trot, 104], [-96 + trot * 1.4, 140]], 41, '#5a1ab0');
    limb(ctx, [[62, 54], [88 - trot, 108], [116 - trot * 1.4, 140]], 37, '#5a1ab0');
  }
  // ---- body: elongated teardrop, volumetric gradient ----
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-152, 18);
    ctx.bezierCurveTo(-158, -52, -84, -92, 6, -88);   // back
    ctx.bezierCurveTo(88, -84, 142, -52, 148, 2);    // chest
    ctx.bezierCurveTo(152, 52, 96, 84, 8, 86);       // belly front
    ctx.bezierCurveTo(-84, 88, -146, 74, -152, 18);  // belly rear
    ctx.closePath();
  };
  // (back kept smooth; cheek tufts carry the fur silhouette)
  const bg = ctx.createLinearGradient(-120, -100, 130, 95);
  bg.addColorStop(0, '#e07bff'); bg.addColorStop(0.38, '#a83dff');
  bg.addColorStop(0.72, '#641ec0'); bg.addColorStop(1, '#3d0f7a');
  bodyPath(); ctx.fillStyle = bg; ctx.fill();
  ctx.save(); bodyPath(); ctx.clip();
  // cream belly + chest
  ctx.fillStyle = '#ffe9f6';
  ctx.beginPath(); ctx.ellipse(30, 84, 104, 40, -0.06, 0, 7); ctx.fill();
  const bellyShade = ctx.createLinearGradient(0, 30, 0, 95);
  bellyShade.addColorStop(0, 'rgba(255,255,255,0)'); bellyShade.addColorStop(1, 'rgba(190,120,190,.4)');
  ctx.fillStyle = bellyShade; ctx.fillRect(-160, 20, 320, 80);
  // flank shadow (cool, rear/bottom) + warm key wash (front/top)
  const flank = ctx.createLinearGradient(-160, 0, 160, 0);
  flank.addColorStop(0, 'rgba(14,0,48,.55)'); flank.addColorStop(0.45, 'rgba(14,0,48,0)');
  flank.addColorStop(0.82, 'rgba(255,170,80,.20)'); flank.addColorStop(1, 'rgba(255,190,90,.42)');
  ctx.fillStyle = flank; ctx.fillRect(-165, -100, 330, 200);
  const topLight = ctx.createLinearGradient(0, -100, 0, 30);
  topLight.addColorStop(0, 'rgba(255,225,250,.32)'); topLight.addColorStop(1, 'rgba(255,225,250,0)');
  ctx.fillStyle = topLight; ctx.fillRect(-165, -100, 330, 130);
  // back stripes
  ctx.strokeStyle = 'rgba(38,6,92,.32)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const sx of [-104, -58, -10, 38]) {
    ctx.beginPath(); ctx.moveTo(sx, -84);
    ctx.quadraticCurveTo(sx + 14, -40, sx + 4, 2); ctx.stroke();
  }
  // specular sweep on the shoulder
  ctx.fillStyle = 'rgba(255,255,255,.78)';
  ctx.beginPath(); ctx.ellipse(60, -56, 78, 23, -0.42, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.98)';
  ctx.beginPath(); ctx.ellipse(40, -66, 34, 10, -0.42, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.ellipse(-52, -62, 44, 13, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.beginPath(); ctx.ellipse(28, -72, 30, 6, -0.42, 0, 7); ctx.fill();
  ctx.restore();
  bodyPath(); ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.stroke();
  // rim lights: teal along back, warm along chest/belly front
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(170,252,255,1)'; ctx.lineWidth = gloss > 1 ? 18 : gloss ? 15 : 10; // polish86 gloss2 rim lift (cover only, p83 recipe)
  ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = gloss > 1 ? 46 : gloss ? 34 : 19;
  ctx.beginPath(); ctx.moveTo(-146, -6);
  ctx.bezierCurveTo(-140, -64, -70, -94, 22, -90); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,196,110,.95)';
  ctx.shadowColor = '#ffb02a';
  ctx.beginPath(); ctx.moveTo(96, -72);
  ctx.bezierCurveTo(142, -46, 152, 4, 138, 48); ctx.stroke();
  ctx.shadowBlur = 0;
  // ---- near legs (bright, in front) ----
  if (pose === 'leap') {
    limb(ctx, [[-70, 58], [-150, 128], [-228, 118]], 45, '#c05cff'); // hind driving back-down
    limb(ctx, [[96, 40], [168, 78], [196, 34]], 41, '#cf6bff'); // front reaching for the comet
  } else if (pose === 'crouch') {
    limb(ctx, [[-64, 62], [-128, 116], [-70, 142]], 47, '#c05cff'); // hind coiled
    limb(ctx, [[92, 54], [104, 114], [132, 138]], 41, '#cf6bff'); // front planted, braced
  } else if (pose === 'celebrate') {
    limb(ctx, [[-62, 60], [-116, 120], [-64, 148]], 47, '#c05cff');
    limb(ctx, [[92, 30], [168, -34], [186, -104]], 41, '#cf6bff'); // paw raised high
  } else {
    limb(ctx, [[-66, 56], [-96 - trot, 112], [-64 - trot * 1.4, 148]], 45, '#c05cff');
    limb(ctx, [[94, 50], [122 + trot, 106], [152 + trot * 1.4, 146]], 41, '#cf6bff');
  }
  // ---- head (3/4 view, looking at the comet) ----
  ctx.save(); ctx.translate(head.x, head.y); ctx.scale(headScale, headScale);
  ctx.rotate(pose === 'crouch' ? 0.22 : pose === 'leap' ? -0.10 : 0);
  const hr = head.r;
  // ears (far darker, near bright), pink inners, tufts
  for (const [ex, ey, s, col] of [[-46, -52, 0.86, '#6d1fd0'], [30, -62, 1, '#c05cff']]) {
    ctx.save(); ctx.translate(ex, ey); ctx.scale(s, s); ctx.rotate(ex < 0 ? -0.34 : 0.16);
    ctx.beginPath(); ctx.moveTo(-34, 26); ctx.lineTo(-6, -66); ctx.lineTo(38, 14); ctx.closePath();
    const eg = ctx.createLinearGradient(0, -66, 0, 26);
    eg.addColorStop(0, '#d65cff'); eg.addColorStop(1, col);
    ctx.fillStyle = eg; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, 16); ctx.lineTo(-6, -42); ctx.lineTo(24, 8); ctx.closePath();
    ctx.fillStyle = '#ff7ad9'; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(-20, 16); ctx.lineTo(-6, -42); ctx.lineTo(2, 12); ctx.closePath();
    ctx.fillStyle = 'rgba(120,10,90,.45)'; ctx.fill();
    ctx.restore();
  }
  // cheek fur points
  ctx.fillStyle = '#7b2ff7'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-hr * 0.86, -6 + i * 26); ctx.lineTo(-hr - 20 + i * 6, 8 + i * 26);
    ctx.lineTo(-hr * 0.84, 22 + i * 26); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const hg = ctx.createLinearGradient(-hr, -hr, hr, hr);
  if (gloss > 4) { hg.addColorStop(0, '#ff8df8'); hg.addColorStop(0.4, '#e02bff'); hg.addColorStop(0.78, '#9200f2'); hg.addColorStop(1, '#5c00c4'); } // polish95 gloss5 focal heat +8-10% (gate111 caizhao/kiarash heat splits)
  else if (gloss > 3) { hg.addColorStop(0, '#ff7df7'); hg.addColorStop(0.4, '#d61fff'); hg.addColorStop(0.78, '#8500e8'); hg.addColorStop(1, '#5200b8'); } // polish91 gloss4 brighter saturated fur
  else if (gloss > 2) { hg.addColorStop(0, '#ff6ff5'); hg.addColorStop(0.4, '#cc1aff'); hg.addColorStop(0.78, '#7a00e0'); hg.addColorStop(1, '#4a00a8'); } // polish88 gloss3 saturated fur
  else { hg.addColorStop(0, '#f58dff'); hg.addColorStop(0.4, '#b84dff'); hg.addColorStop(0.78, '#6d24cc'); hg.addColorStop(1, '#48148f'); }
  ctx.beginPath(); ctx.ellipse(0, 0, hr, hr * 0.92, 0, 0, 7);
  ctx.fillStyle = hg; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, hr - 4, hr * 0.92 - 4, 0, 0, 7); ctx.clip();
  // warm comet key-light pool on forehead + cheek (front/top)
  const key = ctx.createRadialGradient(hr * 0.72, -hr * 0.55, 6, hr * 0.72, -hr * 0.55, hr * 1.5);
  key.addColorStop(0, gloss > 4 ? 'rgba(255,182,42,.79)' : gloss > 3 ? 'rgba(255,190,50,.72)' : gloss > 2 ? 'rgba(255,195,60,.66)' : gloss > 1 ? 'rgba(255,224,150,.48)' : 'rgba(255,214,130,.34)'); // polish86 gloss2 / polish88 gloss3 / polish91 gloss4 saturated key
  key.addColorStop(0.45, gloss > 4 ? 'rgba(255,102,10,.42)' : gloss > 3 ? 'rgba(255,110,15,.38)' : gloss > 2 ? 'rgba(255,120,20,.34)' : gloss > 1 ? 'rgba(255,160,80,.30)' : 'rgba(255,150,70,.22)');
  key.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = key; ctx.fillRect(-hr, -hr, hr * 2, hr * 2);
  // cool shadow wrapping the back of the head
  const wrap = ctx.createLinearGradient(-hr, 0, hr * 0.4, 0);
  wrap.addColorStop(0, 'rgba(12,0,44,.6)'); wrap.addColorStop(1, 'rgba(12,0,44,0)');
  ctx.fillStyle = wrap; ctx.fillRect(-hr, -hr, hr * 1.5, hr * 2);
  if (gloss > 2) { // polish88 gloss3: saturation-blend fur lift (cover faces only, gate104 caizhao gloss/flat fault) - hue+luminance preserved, specular/muzzle drawn after stay clean
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = 'rgba(255,0,255,1)'; ctx.fillRect(-hr, -hr, hr * 2, hr * 2);
    if (gloss > 4) { // polish95 warm heat overlay inside face clip, before specular/eyes
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = 'rgba(255,110,30,.20)'; ctx.fillRect(-hr, -hr, hr * 2, hr * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // gloss specular
  ctx.fillStyle = gloss > 3 ? 'rgba(255,255,255,.92)' : gloss > 1 ? 'rgba(255,255,255,.84)' : 'rgba(255,255,255,.72)'; // polish86 gloss2 / polish91 gloss4 specular lift
  ctx.beginPath(); ctx.ellipse(-hr * 0.30, -hr * 0.58, hr * (gloss > 3 ? 0.38 : gloss > 2 ? 0.42 : gloss > 1 ? 0.64 : 0.58), hr * (gloss > 3 ? 0.15 : gloss > 2 ? 0.17 : gloss > 1 ? 0.25 : 0.22), -0.45, 0, 7); // polish88 gloss3 tighter specular ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,1)';
  ctx.beginPath(); ctx.ellipse(-hr * 0.42, -hr * 0.66, hr * 0.32, hr * 0.13, -0.45, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath(); ctx.ellipse(-hr * 0.62, hr * 0.08, hr * 0.2, hr * 0.34, 0.25, 0, 7); ctx.fill();
  // hard specular streaks: glossy-object finish, not soft shading
  ctx.fillStyle = 'rgba(255,255,255,.98)';
  ctx.beginPath(); ctx.ellipse(-hr * 0.46, -hr * 0.70, hr * 0.20, hr * 0.055, -0.45, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.ellipse(hr * 0.30, hr * 0.20, hr * 0.16, hr * 0.05, -0.35, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath(); ctx.arc(-hr * 0.70, -hr * 0.28, hr * 0.07, 0, 7); ctx.fill();
  // rosy cheek + cream muzzle
  ctx.fillStyle = gloss > 4 ? 'rgba(255,18,158,.76)' : gloss > 3 ? 'rgba(255,30,165,.70)' : gloss > 2 ? 'rgba(255,45,170,.62)' : 'rgba(255,110,190,.55)'; // polish88 gloss3 / polish91 gloss4 cheek
  ctx.beginPath(); ctx.ellipse(-hr * 0.52, hr * 0.34, 24, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = gloss > 4 ? '#ffaddf' : gloss > 3 ? '#ffb8e6' : gloss > 2 ? '#ffc7ec' : '#ffe9f6'; // polish88 gloss3 / polish91 gloss4 muzzle
  ctx.beginPath(); ctx.ellipse(hr * 0.42, hr * 0.42, hr * 0.52, hr * 0.4, 0, 0, 7); ctx.fill();
  const mz = ctx.createLinearGradient(0, hr * 0.1, 0, hr * 0.85);
  mz.addColorStop(0, 'rgba(255,255,255,0)'); mz.addColorStop(1, 'rgba(190,120,190,.38)');
  ctx.fillStyle = mz; ctx.fillRect(0, 0, hr, hr);
  ctx.restore();
  ctx.strokeStyle = 'rgba(22,3,56,.85)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(hr * 0.42, hr * 0.42, hr * 0.52, hr * 0.4, 0, 0, 7); ctx.stroke();
  // rim: teal back/top, warm front
  ctx.lineCap = 'round'; ctx.lineWidth = gloss > 4 ? 23 : gloss > 3 ? 21 : gloss > 1 ? 19 : gloss ? 15 : 10; // polish86 gloss2 / polish91 gloss4 head rim lift
  ctx.strokeStyle = gloss > 4 ? 'rgba(10,238,255,1)' : gloss > 2 ? 'rgba(30,230,255,1)' : 'rgba(170,252,255,1)'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = gloss > 4 ? 48 : gloss > 1 ? 44 : gloss ? 32 : 18; // polish95 rim glow +9% // polish88 gloss3 saturated teal rim
  ctx.beginPath(); ctx.ellipse(0, 0, hr - 3, hr * 0.92 - 3, 0, Math.PI * 0.72, Math.PI * 1.52); ctx.stroke();
  ctx.strokeStyle = gloss > 4 ? 'rgba(255,165,22,1)' : gloss > 2 ? 'rgba(255,175,35,1)' : gloss > 1 ? 'rgba(255,228,170,1)' : 'rgba(255,205,120,.98)'; ctx.shadowColor = '#ffb02a'; // polish88 gloss3 saturated warm rim
  ctx.beginPath(); ctx.ellipse(0, 0, hr - 3, hr * 0.92 - 3, 0, -Math.PI * 0.42, Math.PI * 0.30); ctx.stroke();
  ctx.shadowBlur = 0;
  // forehead stripes + gold CENTRE target ring (the contact point)
  ctx.strokeStyle = '#37f4ff'; ctx.lineWidth = 8; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 9;
  for (const dx of [-34, -6]) {
    ctx.beginPath(); ctx.moveTo(dx, -hr * 0.86); ctx.lineTo(dx + 8, -hr * 0.52); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  const pulse = 1 + Math.sin(t * 4) * 0.07;
  ctx.save(); ctx.translate(hr * 0.62, -hr * 0.62); ctx.rotate(0.5);
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 6; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.ellipse(0, 0, 30 * pulse, 15 * pulse, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 7, 0, 0, 7); ctx.fill();
  ctx.restore(); ctx.shadowBlur = 0;
  // eyes looking up-forward at the comet; determined brows
  const blink = Math.sin(t * 0.9) > 0.985;
  for (const [ex, ey, s] of [[-32, -14, 1], [32, -16, 1]]) {
    ctx.strokeStyle = INK; ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 28 * s, ey - 52 * s); ctx.lineTo(ex + 30 * s, ey - (pose === 'crouch' ? 42 : 54) * s);
    ctx.stroke();
    ctx.fillStyle = '#f4feff'; ctx.shadowColor = '#37f4ff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(ex, ey, 33 * s, blink ? 5 : 44 * s, 0, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = INK; ctx.lineWidth = 6 * s; ctx.stroke();
    if (!blink) {
      // iris + pupil centred: direct eye contact with the viewer
      ctx.fillStyle = gloss > 4 ? '#0796dd' : gloss > 3 ? '#0a86c8' : '#0b6fa8'; // polish91 gloss4 iris
      ctx.beginPath(); ctx.ellipse(ex, ey - 1 * s, 21 * s, 33 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = gloss > 4 ? '#63ecff' : gloss > 3 ? '#4fe3ff' : '#37c8e8'; // polish91 gloss4 iris gloss
      ctx.beginPath(); ctx.ellipse(ex, ey - 10 * s, 14 * s, 20 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#0a0220';
      ctx.beginPath(); ctx.ellipse(ex, ey - 2 * s, 11 * s, 26 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 8 * s, ey - 20 * s, 9.5 * s, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 9 * s, ey + 12 * s, 5 * s, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#2a0a52'; ctx.lineWidth = 6 * s;
    ctx.beginPath(); ctx.ellipse(ex, ey, 33 * s, 44 * s, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex + 25 * s, ey - 27 * s); ctx.lineTo(ex + 38 * s, ey - 36 * s); ctx.stroke();
  }
  // nose + open mouth + fang
  ctx.fillStyle = '#ff2f96'; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(hr * 0.66, hr * 0.24); ctx.lineTo(hr * 0.98, hr * 0.30);
  ctx.lineTo(hr * 0.78, hr * 0.48); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.stroke();
  if (pose === 'crouch') { // gritted teeth, coiled
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(hr * 0.34, hr * 0.52, hr * 0.52, 17, 7); ctx.fill();
    ctx.strokeStyle = '#3a1160'; ctx.lineWidth = 4; ctx.stroke();
    for (const dx of [0.47, 0.60, 0.73]) {
      ctx.beginPath(); ctx.moveTo(hr * dx, hr * 0.53); ctx.lineTo(hr * dx, hr * 0.52 + 15); ctx.stroke();
    }
  } else { // open delighted / effort mouth
    ctx.fillStyle = '#5a0a3a';
    ctx.beginPath(); ctx.ellipse(hr * 0.58, hr * 0.62, 21, 16, 0.15, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.fillStyle = '#ff7ad9';
    ctx.beginPath(); ctx.ellipse(hr * 0.60, hr * 0.70, 13, 7, 0.15, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(hr * 0.70, hr * 0.50); ctx.lineTo(hr * 0.82, hr * 0.52);
    ctx.lineTo(hr * 0.74, hr * 0.66); ctx.closePath(); ctx.fill();
  }
  // whiskers sweeping forward
  for (const [lw, col] of [[5.5, 'rgba(22,3,56,.85)'], [3.5, 'rgba(255,255,255,.95)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(hr * 0.62, hr * (0.34 + i * 0.11));
      ctx.quadraticCurveTo(hr * 1.05, hr * (0.24 + i * 0.15), hr * 1.28, hr * (0.18 + i * 0.18));
      ctx.stroke();
    }
  }
  if (gloss > 2) { // polish88 gloss3 full-face saturation pass (hue+luminance locked, advice: shadow-side chroma, no hue shift); eye whites stay white
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, hr, hr * 0.92, 0, 0, 7); ctx.clip();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = gloss > 3 ? 'rgba(255,0,255,1)' : 'rgba(255,0,255,.96)'; ctx.fillRect(-hr, -hr, hr * 2, hr * 2); // polish91 gloss4
    ctx.restore();
  }
  ctx.restore(); // head
  // collar + bell at the neck
  ctx.strokeStyle = '#ff2f96'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 12;
  const collarDy = (headScale - 1) * 84;
  ctx.beginPath(); ctx.moveTo(head.x - 52, head.y + 58 + collarDy);
  ctx.quadraticCurveTo(head.x - 6, head.y + 88 + collarDy, head.x + 44, head.y + 62 + collarDy); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(head.x - 2, head.y + 88 + collarDy, 17, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(head.x - 2, head.y + 88 + collarDy, 17, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(head.x - 13, head.y + 94 + collarDy); ctx.lineTo(head.x + 9, head.y + 94 + collarDy); ctx.stroke();
  ctx.restore();
}

// Giant faced MOTHER COMET: angry expression, tilted gold crown,
// white-hot crack spreading from the forehead impact point.
export function drawMotherComet(ctx, c, t) {
  const r = c.r, crack = c.crack ?? (c.maxHp ? (c.maxHp - c.hp + 1) / (c.maxHp + 1) : 0.6);
  ctx.save(); ctx.translate(c.x, c.y);
  // flame tail streaming up-right (she falls down-left at the cat)
  const ta = c.tailAngle ?? -0.72;
  for (let i = 0; i < 6; i++) {
    const d = r * (0.72 + i * 0.34) + Math.sin(t * 20 + i * 2) * 6;
    const fx = Math.cos(ta) * d, fy = Math.sin(ta) * d, fr = r * (0.62 - i * 0.075);
    const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, fr);
    fg.addColorStop(0, `rgba(255,${170 - i * 22},50,${0.85 - i * 0.12})`);
    fg.addColorStop(1, 'rgba(232,58,26,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.fill();
  }
  // outer glow halo
  const halo = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.6);
  halo.addColorStop(0, c.gloss > 4 ? 'rgba(255,102,38,.74)' : c.gloss > 1 ? 'rgba(255,110,50,.68)' : 'rgba(255,90,42,.55)'); // polish86 gloss2 comet halo lift
  halo.addColorStop(1, 'rgba(255,90,42,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, 7); ctx.fill();
  // rocky sphere, warm key top-left, deep red terminator bottom-right
  const g = ctx.createRadialGradient(-r * 0.34, -r * 0.4, r * 0.08, 0, 0, r * 1.08);
  if (c.gloss > 4) { g.addColorStop(0, '#fff75c'); g.addColorStop(0.30, '#ffc400'); g.addColorStop(0.62, '#ff7300'); g.addColorStop(0.86, '#ff3d00'); g.addColorStop(1, '#c41e00'); } // polish95 gloss5 focal heat +8-10%
  else if (c.gloss > 3) { g.addColorStop(0, '#fff04d'); g.addColorStop(0.30, '#ffb300'); g.addColorStop(0.62, '#ff6600'); g.addColorStop(0.86, '#f03200'); g.addColorStop(1, '#b81a00'); } // polish91 gloss4 brighter saturated sphere
  else if (c.gloss > 2) { g.addColorStop(0, '#ffec4d'); g.addColorStop(0.30, '#ffaa00'); g.addColorStop(0.62, '#ff5c00'); g.addColorStop(0.86, '#e82e00'); g.addColorStop(1, '#a81400'); } // polish88 gloss3 saturated sphere
  else { g.addColorStop(0, '#fff6d8'); g.addColorStop(0.30, '#ffb02a'); g.addColorStop(0.62, '#ff6a1a'); g.addColorStop(0.86, '#e83a12'); g.addColorStop(1, '#a81e08'); }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = g;
  ctx.shadowColor = '#ff5a2a'; ctx.shadowBlur = 42; ctx.fill(); ctx.shadowBlur = 0;
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip();
  // rock facets
  const facets = [[-0.62, -0.5, 0.34], [0.5, -0.66, 0.3], [0.74, 0.34, 0.36], [-0.2, 0.78, 0.4], [0.12, 0.1, 0.26]];
  for (const [fx, fy, fs] of facets) {
    ctx.fillStyle = 'rgba(140,36,2,.28)';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.28 + fx * 3, rr = r * fs * (0.72 + ((i * 37) % 10) / 22);
      const px = fx * r + Math.cos(a) * rr, py = fy * r + Math.sin(a) * rr * 0.8;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  // craters with lit rims
  for (const [cx, cy, cr] of [[-0.58, 0.42, 0.15], [0.62, -0.34, 0.12], [0.3, 0.66, 0.1], [-0.78, -0.18, 0.09]]) {
    ctx.fillStyle = 'rgba(110,26,2,.55)';
    ctx.beginPath(); ctx.ellipse(cx * r, cy * r, cr * r, cr * r * 0.78, 0.6, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,170,.8)'; ctx.lineWidth = Math.max(3, r * 0.03);
    ctx.beginPath(); ctx.ellipse(cx * r, cy * r, cr * r, cr * r * 0.78, 0.6, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
  }
  if (c.gloss > 2) { // polish88 gloss3: saturation-blend sphere lift (cover face only), specular after stays white
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = 'rgba(255,90,0,1)'; ctx.fillRect(-r, -r, r * 2, r * 2);
    if (c.gloss > 4) { // polish95 warm heat overlay inside sphere clip, before specular/face
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = 'rgba(255,90,0,.18)'; ctx.fillRect(-r, -r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // gloss
  ctx.fillStyle = c.gloss > 3 ? 'rgba(255,255,255,.98)' : c.gloss > 1 ? 'rgba(255,255,255,.96)' : c.gloss ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.75)'; // polish86 gloss2 / polish91 gloss4 specular lift
  ctx.beginPath(); ctx.ellipse(-r * 0.42, -r * 0.56, r * (c.gloss > 3 ? 0.27 : c.gloss > 2 ? 0.30 : c.gloss > 1 ? 0.44 : c.gloss ? 0.38 : 0.3), r * (c.gloss > 3 ? 0.13 : c.gloss > 2 ? 0.15 : c.gloss > 1 ? 0.21 : c.gloss ? 0.18 : 0.14), -0.55, 0, 7); // polish88 gloss3 tighter specular ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.beginPath(); ctx.ellipse(-r * 0.48, -r * 0.62, r * 0.13, r * 0.06, -0.55, 0, 7); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
  ctx.strokeStyle = '#2a0518'; ctx.lineWidth = Math.max(7, r * 0.075); ctx.stroke();
  ctx.strokeStyle = c.gloss > 4 ? 'rgba(255,182,38,1)' : c.gloss > 2 ? 'rgba(255,190,55,1)' : 'rgba(255,230,170,1)'; ctx.lineWidth = Math.max(4, r * (c.gloss > 4 ? 0.098 : c.gloss > 3 ? 0.090 : c.gloss > 1 ? 0.078 : c.gloss ? 0.062 : 0.042)); // polish95 rim +9% // polish88 gloss3 / polish91 gloss4 saturated rim ctx.lineCap = 'round'; // polish86 gloss2 rim lift
  ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = c.gloss > 4 ? 42 : c.gloss > 1 ? 38 : c.gloss ? 26 : 12;
  ctx.beginPath(); ctx.arc(0, 0, r - ctx.lineWidth, Math.PI * 0.78, Math.PI * 1.42); ctx.stroke();
  ctx.shadowBlur = 0;
  // ---- angry face (eyes glare down-left at the cat) ----
  for (const s of [-1, 1]) {
    const ex = s * r * 0.34, ey = -r * 0.16;
    ctx.fillStyle = '#fff8e8'; ctx.strokeStyle = '#2a0518'; ctx.lineWidth = Math.max(4, r * 0.04);
    ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.22, r * 0.27, s * 0.18, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c21430';
    ctx.beginPath(); ctx.ellipse(ex - r * 0.05, ey + r * 0.04, r * 0.11, r * 0.165, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a0208';
    ctx.beginPath(); ctx.ellipse(ex - r * 0.06, ey + r * 0.05, r * 0.055, r * 0.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex - r * 0.1, ey - r * 0.04, r * 0.042, 0, 7); ctx.fill();
    // heavy angled brow
    ctx.strokeStyle = '#5a0e02'; ctx.lineWidth = r * 0.11; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - s * r * 0.26, ey - r * 0.36);
    ctx.lineTo(ex + s * r * 0.24, ey - r * 0.52); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,190,90,.85)'; ctx.lineWidth = r * 0.035;
    ctx.beginPath();
    ctx.moveTo(ex - s * r * 0.26, ey - r * 0.405);
    ctx.lineTo(ex + s * r * 0.24, ey - r * 0.565); ctx.stroke();
  }
  // fanged roar mouth
  ctx.save(); ctx.translate(-r * 0.05, r * 0.42); ctx.rotate(-0.06);
  ctx.fillStyle = '#4a0208'; ctx.strokeStyle = '#2a0518'; ctx.lineWidth = Math.max(4, r * 0.04);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.4, r * 0.27, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath(); ctx.ellipse(0, r * 0.13, r * 0.26, r * 0.12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff8e8';
  for (const [fx, fl] of [[-0.3, 0.3], [-0.1, 0.2], [0.12, 0.22], [0.32, 0.32]]) {
    ctx.beginPath();
    ctx.moveTo(r * fx - r * 0.07, -r * 0.2); ctx.lineTo(r * fx + r * 0.07, -r * 0.2);
    ctx.lineTo(r * fx, -r * 0.2 + r * fl); ctx.closePath(); ctx.fill();
  }
  for (const fx of [-0.2, 0.02, 0.24]) {
    ctx.beginPath();
    ctx.moveTo(r * fx - r * 0.055, r * 0.22); ctx.lineTo(r * fx + r * 0.055, r * 0.22);
    ctx.lineTo(r * fx, r * 0.05); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // ---- white-hot crack from the impact point (left edge) ----
  const ix = -r * 0.94, iy = r * 0.06;
  const branches = [
    [[ix, iy], [-r * 0.6, -r * 0.1], [-r * 0.34, -r * 0.34], [-r * 0.05, -r * 0.52]],
    [[ix, iy], [-r * 0.58, r * 0.2], [-r * 0.4, r * 0.52], [-r * 0.12, r * 0.74]],
    [[-r * 0.6, -r * 0.1], [-r * 0.52, -r * 0.44], [-r * 0.6, -r * 0.72]],
    [[-r * 0.58, r * 0.2], [-r * 0.78, r * 0.48]],
    [[-r * 0.34, -r * 0.34], [-r * 0.1, -r * 0.24], [r * 0.16, -r * 0.4]],
  ];
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const nBr = Math.max(2, Math.round(branches.length * (0.35 + crack * 0.65)));
  for (const [lw, col, blur] of [[r * 0.075, 'rgba(90,10,0,.9)', 0], [r * 0.045, '#ff8a2a', 16], [r * 0.02, '#fff6d8', 10]]) {
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2.5, lw);
    ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = blur;
    for (let b = 0; b < nBr; b++) {
      ctx.beginPath();
      branches[b].forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0;
  // impact star at the contact point
  ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = 26;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, rr = i % 2 ? r * 0.11 : r * 0.3;
    const px = ix + Math.cos(a) * rr, py = iy + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  // ---- tilted gold crown, cracked ----
  ctx.save(); ctx.translate(r * 0.3, -r * 0.94); ctx.rotate(0.34);
  const cw = r * 0.78, ch = r * 0.42;
  const cg = ctx.createLinearGradient(0, -ch, 0, 0);
  if (c.gloss > 4) { cg.addColorStop(0, '#fff3a0'); cg.addColorStop(0.55, '#ffd02e'); cg.addColorStop(1, '#e89a00'); } else { cg.addColorStop(0, '#ffe98a'); cg.addColorStop(0.55, '#ffc21f'); cg.addColorStop(1, '#d98a00'); } // polish95 crown crisper
  ctx.fillStyle = cg; ctx.strokeStyle = '#5a3200'; ctx.lineWidth = Math.max(4, r * 0.04); ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-cw / 2, 0); ctx.lineTo(-cw / 2, -ch * 0.62); ctx.lineTo(-cw * 0.26, -ch * 0.3);
  ctx.lineTo(-cw * 0.13, -ch); ctx.lineTo(0, -ch * 0.34); ctx.lineTo(cw * 0.16, -ch * 0.92);
  ctx.lineTo(cw * 0.3, -ch * 0.3); ctx.lineTo(cw / 2, -ch * 0.58); ctx.lineTo(cw / 2, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.fillRect(-cw / 2 + 4, -ch * 0.6, cw * 0.2, ch * 0.52);
  for (const [jx, col] of [[-0.3, c.gloss > 3 ? '#ff1493' : '#ff2f96'], [0, c.gloss > 3 ? '#00e5ff' : '#37f4ff'], [0.3, c.gloss > 3 ? '#00ff88' : '#5dff9d']]) { // polish91 gloss4 crown gems
    ctx.fillStyle = col; ctx.strokeStyle = '#5a3200'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cw * jx, -ch * 0.18, r * 0.055, 0, 7); ctx.fill(); ctx.stroke();
    if (c.gloss > 3) { ctx.fillStyle = c.gloss > 4 ? 'rgba(255,255,255,1)' : 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(cw * jx - r * 0.018, -ch * 0.18 - r * 0.02, r * (c.gloss > 4 ? 0.020 : 0.016), 0, 7); ctx.fill(); }
  }
  ctx.strokeStyle = 'rgba(90,50,0,.9)'; ctx.lineWidth = Math.max(3, r * 0.03); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-cw * 0.05, -ch * 0.98); ctx.lineTo(cw * 0.06, -ch * 0.55);
  ctx.lineTo(-cw * 0.04, -ch * 0.2); ctx.stroke();
  ctx.restore();
  if (c.gloss > 2) { // polish88 gloss3 full-face saturation pass (hue+luminance locked); fangs/eye whites stay near-white
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = c.gloss > 3 ? 'rgba(255,90,0,1)' : 'rgba(255,90,0,.96)'; ctx.fillRect(-r, -r, r * 2, r * 2); // polish91 gloss4
    ctx.restore();
  }
  ctx.restore();
}

// Regular comet: warm rocky ball, flame tail, optional hazard ring /
// trajectory arc. Split halves part after a weak bounce.
export function drawComet(ctx, c, t) {
  const INK2 = '#2a0518';
  ctx.save();
  if (c.streak) {
    const a = Math.atan2(c.vy, c.vx), px = -Math.sin(a), py = Math.cos(a);
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const off = i * c.r * 0.42, len = (120 - Math.abs(i) * 24) * (c.r / 40);
      const sx = c.x + px * off - Math.cos(a) * c.r * 0.75;
      const sy = c.y + py * off - Math.sin(a) * c.r * 0.75;
      ctx.strokeStyle = i === 0 ? '#ffffff' : 'rgba(255,190,80,.85)';
      ctx.lineWidth = i === 0 ? 8 : 6;
      ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx - Math.cos(a) * len, sy - Math.sin(a) * len); ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  const ang = Math.atan2(c.vy, c.vx), fs = c.r / 42;
  for (let i = 0; i < 5; i++) {
    const d = (26 + i * 17 + Math.sin(t * 22 + i * 2) * 5) * fs;
    const fx = c.x - Math.cos(ang) * d, fy = c.y - Math.sin(ang) * d;
    const rr = (30 - i * 5) * fs;
    const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, rr);
    fg.addColorStop(0, `rgba(255,${190 - i * 28},60,${0.8 - i * 0.14})`);
    fg.addColorStop(1, 'rgba(255,110,26,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, rr, 0, 7); ctx.fill();
  }
  const halo = ctx.createRadialGradient(c.x, c.y, c.r * 0.5, c.x, c.y, c.r * 1.55);
  halo.addColorStop(0, 'rgba(255,176,42,.5)'); halo.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 1.55, 0, 7); ctx.fill();
  const core = ctx.createRadialGradient(c.x - c.r * 0.3, c.y - c.r * 0.36, 2, c.x, c.y, c.r * 1.05);
  core.addColorStop(0, '#fff3cf'); core.addColorStop(0.34, '#ffb02a');
  core.addColorStop(0.68, '#ff7a1a'); core.addColorStop(1, '#d63c0a');
  ctx.fillStyle = core; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.save(); ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.clip();
  for (const [ox, oy, orr] of [[-0.45, 0.34, 0.14], [0.42, 0.44, 0.11], [0.56, -0.26, 0.09], [-0.08, -0.6, 0.07]]) {
    ctx.fillStyle = 'rgba(120,32,2,.5)';
    ctx.beginPath(); ctx.ellipse(c.x + c.r * ox, c.y + c.r * oy, c.r * orr, c.r * orr * 0.78, 0.6, 0, 7); ctx.fill();
  }
  if (c.cracked) { // perfect-zone graze / boss-hit crack on a regular
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = Math.max(3, c.r * 0.07); ctx.lineCap = 'round';
    ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(c.x - c.r * 0.7, c.y + c.r * 0.5);
    ctx.lineTo(c.x - c.r * 0.2, c.y - c.r * 0.05);
    ctx.lineTo(c.x + c.r * 0.25, c.y + c.r * 0.3);
    ctx.lineTo(c.x + c.r * 0.62, c.y - c.r * 0.42); ctx.stroke(); ctx.shadowBlur = 0;
  }
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.beginPath(); ctx.ellipse(c.x - c.r * 0.36, c.y - c.r * 0.46, c.r * 0.2, c.r * 0.12, -0.5, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = INK2; ctx.lineWidth = Math.max(6, c.r * 0.1);
  ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 7); ctx.stroke();
  // angry face on every comet: the hazard is a character, readable
  // at sheet scale (big eyes, brows, fanged mouth)
  for (const sd of [-1, 1]) {
    const ex = c.x + sd * c.r * 0.34, ey = c.y - c.r * 0.2;
    ctx.fillStyle = '#fff8e8'; ctx.strokeStyle = INK2; ctx.lineWidth = Math.max(3, c.r * 0.045);
    ctx.beginPath(); ctx.ellipse(ex, ey, c.r * 0.2, c.r * 0.25, sd * 0.15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c21430';
    ctx.beginPath(); ctx.ellipse(ex - c.r * 0.04, ey + c.r * 0.05, c.r * 0.1, c.r * 0.15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a0208';
    ctx.beginPath(); ctx.ellipse(ex - c.r * 0.05, ey + c.r * 0.06, c.r * 0.05, c.r * 0.09, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex - c.r * 0.08, ey - c.r * 0.04, c.r * 0.04, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5a0e02'; ctx.lineWidth = c.r * 0.11; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - sd * c.r * 0.24, ey - c.r * 0.34);
    ctx.lineTo(ex + sd * c.r * 0.22, ey - c.r * 0.5); ctx.stroke();
  }
  ctx.save(); ctx.translate(c.x - c.r * 0.04, c.y + c.r * 0.42); ctx.rotate(-0.05);
  ctx.fillStyle = '#4a0208'; ctx.strokeStyle = INK2; ctx.lineWidth = Math.max(3, c.r * 0.045);
  ctx.beginPath(); ctx.ellipse(0, 0, c.r * 0.38, c.r * 0.25, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath(); ctx.ellipse(0, c.r * 0.12, c.r * 0.24, c.r * 0.11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff8e8';
  for (const [fx, fl] of [[-0.28, 0.28], [-0.08, 0.18], [0.12, 0.2], [0.3, 0.3]]) {
    ctx.beginPath();
    ctx.moveTo(c.r * fx - c.r * 0.065, -c.r * 0.18); ctx.lineTo(c.r * fx + c.r * 0.065, -c.r * 0.18);
    ctx.lineTo(c.r * fx, -c.r * 0.18 + c.r * fl); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (c.hazard) {
    const rr = c.r + 20;
    ctx.strokeStyle = 'rgba(255,47,109,.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(c.x, c.y, rr + 16, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ff2f6d'; ctx.lineWidth = 16;
    ctx.setLineDash([32, 17]); // polish75: fewer, longer dashes
    ctx.shadowColor = '#ff2f6d'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(c.x, c.y, rr, t * 1.8, t * 1.8 + 7); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;
  }
  // polish76 (gate92 zoom): trajectory drawn LAST, over halo/
  // flames, dots dia 32 source (hazard) so the path into the
  // split roof registers in the 192x80 duel tile (p75 dia ~20
  // rendered ~4px and 0/22 verdicts mentioned it). Path follows
  // the real physics (arcSf speed factor) to the ridge floor.
  if (!c.noArc && c.vy > 0) {
    const sf = c.arcSf ?? 1, dia = c.hazard ? 32 : 20;
    const floor = c.arcFloor ?? ROOF_Y;
    const pos = dt => [c.x + c.vx * sf * dt,
      c.y + c.vy * sf * dt + 230 * sf * sf * dt * dt];
    // time when the path reaches the floor (ridge / rooftops)
    const aq = 230 * sf * sf, bq = c.vy * sf, cq = c.y - floor;
    const tEnd = Math.max(0, (-bq + Math.sqrt(Math.max(0, bq * bq - 4 * aq * cq))) / (2 * aq));
    let tStart = 0;
    while (tStart < tEnd) {
      const [px, py] = pos(tStart);
      if (Math.hypot(px - c.x, py - c.y) >= c.r + 4) break;
      tStart += 0.01;
    }
    if (tEnd - tStart > 0.04) {
      const [sx, sy] = pos(tStart), [ex, ey] = pos(tEnd);
      if (c.hazard) {
        // polish78: SLIM arc ported from p77 (gate94: thick 40/32
        // arc read as lightning bolt, named 1/22, busy cost) — one
        // clean trajectory line comet->roof, countdown untouched
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [lw, col, blur] of [[22, 'rgba(20,2,24,.9)', 0],
          [15, 'rgba(55,220,255,.92)', 12], [8, '#bffbff', 6], [4, '#ffffff', 0]]) {
          ctx.strokeStyle = col; ctx.lineWidth = lw;
          ctx.shadowColor = '#37dcff'; ctx.shadowBlur = blur;
          ctx.beginPath(); ctx.moveTo(sx, sy);
          for (let i = 1; i <= 16; i++) {
            const [px, py] = pos(tStart + (tEnd - tStart) * i / 16);
            ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      } else {
        const pathLen = Math.hypot(ex - sx, ey - sy);
        const n = Math.max(2, Math.min(6, Math.round(pathLen / 62)));
        for (let i = 0; i < n; i++) {
          const [px, py] = pos(tStart + (tEnd - tStart) * (i + 0.5) / n);
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(20,2,24,.95)';
          ctx.lineWidth = 7; ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(px, py, dia / 2, 0, 7); ctx.fill(); ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
      const aa = Math.atan2((c.vy + 460 * sf * tEnd) * sf, c.vx * sf);
      const as = c.hazard ? 44 : 30;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK2; ctx.lineWidth = 6; ctx.lineJoin = 'round';
      ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(aa) * as * 0.7, ey + Math.sin(aa) * as * 0.7);
      ctx.lineTo(ex + Math.cos(aa + 2.5) * as * 0.62, ey + Math.sin(aa + 2.5) * as * 0.62);
      ctx.lineTo(ex + Math.cos(aa - 2.5) * as * 0.62, ey + Math.sin(aa - 2.5) * as * 0.62);
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    }
  }
  ctx.restore();
}

// Collectible crystal shard from a shatter (+400, combo chain).
export function drawShard(ctx, s, t) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot + t * 2.2);
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  halo.addColorStop(0, 'rgba(255,228,94,.6)'); halo.addColorStop(1, 'rgba(255,228,94,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(-14, -20, 14, 20);
  g.addColorStop(0, '#fff6d8'); g.addColorStop(0.45, '#ffb02a'); g.addColorStop(1, '#ff5a2a');
  ctx.fillStyle = g; ctx.strokeStyle = '#2a0518'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(0, -22); ctx.lineTo(13, -4); ctx.lineTo(6, 20); ctx.lineTo(-9, 14); ctx.lineTo(-14, -6);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(6, -4); ctx.lineTo(-3, -2); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Hold-charge ring: weak (cyan) / PERFECT (gold) / OVERCHARGE (red)
// zones as arcs, bright fill to the current charge, needle + ticks.
export function drawChargeRing(ctx, x, y, r, charge, t) {
  const a0 = -Math.PI * 0.78, sweep = Math.PI * 1.56;
  const zones = [[0, 0.42, '#37c8e8'], [0.42, 0.75, '#ffd76a'], [0.75, 1, '#ff2f6d']];
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(3,0,18,.78)'; ctx.lineWidth = 35; // polish75: charge state obvious at tile scale
  ctx.beginPath(); ctx.arc(x, y, r, a0, a0 + sweep); ctx.stroke();
  for (const [lo, hi, col] of zones) {
    ctx.strokeStyle = col; ctx.globalAlpha = 0.42; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.arc(x, y, r, a0 + sweep * lo, a0 + sweep * hi); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const zone = charge > 0.75 ? 'over' : charge >= 0.42 ? 'perfect' : 'weak';
  const fillCol = zone === 'over' ? '#ff2f6d' : zone === 'perfect' ? '#ffe45e' : '#4df7ff';
  ctx.strokeStyle = fillCol; ctx.lineWidth = 26;
  ctx.shadowColor = fillCol; ctx.shadowBlur = zone === 'weak' ? 10 : 24;
  ctx.beginPath(); ctx.arc(x, y, r, a0, a0 + sweep * Math.max(0.012, charge)); ctx.stroke();
  ctx.shadowBlur = 0;
  // zone-boundary ticks
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7;
  for (const f of [0.42, 0.75]) {
    const a = a0 + sweep * f;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 21), y + Math.sin(a) * (r - 21));
    ctx.lineTo(x + Math.cos(a) * (r + 21), y + Math.sin(a) * (r + 21)); ctx.stroke();
  }
  // needle head
  const na = a0 + sweep * charge;
  ctx.fillStyle = '#ffffff'; ctx.shadowColor = fillCol; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(x + Math.cos(na) * r, y + Math.sin(na) * r, zone === 'perfect' ? 20 + Math.sin(t * 10) * 2 : 16, 0, 7);
  ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
  return zone;
}

// Impact shockwave: concentric rings + rays + godray wedges.
export function drawShockwave(ctx, x, y, t, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  // godray wedges fanning from the impact
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + 0.3, len = i % 2 ? 210 : 300;
    const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    g.addColorStop(0, 'rgba(255,214,130,.30)'); g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.055) * len, Math.sin(a - 0.055) * len);
    ctx.lineTo(Math.cos(a + 0.055) * len, Math.sin(a + 0.055) * len);
    ctx.closePath(); ctx.fill();
  }
  for (const [rr, lw, col] of [[104, 8, 'rgba(255,228,94,.9)'], [148, 5, 'rgba(255,255,255,.65)'], [196, 3, 'rgba(255,176,42,.4)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.ellipse(0, 0, rr * (1 + Math.sin(t * 5) * 0.03), rr * 0.82, -0.3, 0, 7); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffe45e'; ctx.lineCap = 'round';
  ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = 16;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + t * 0.6;
    const r1 = 84, r2 = i % 2 ? 118 : 148;
    ctx.lineWidth = i % 2 ? 5 : 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.85);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2 * 0.85); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}

export function drawStarburst(ctx, x, y, t, big = false, scale = 1, heat = 0) { // polish95 heat: cover burst core hotter
  ctx.save(); ctx.translate(x, y);
  const ringR = (big ? 96 : 64) * scale * (1 + Math.sin(t * 6) * 0.06);
  ctx.strokeStyle = heat ? 'rgba(255,214,64,.97)' : 'rgba(255,228,94,.92)'; ctx.lineWidth = heat ? 8 : 7;
  ctx.shadowColor = '#ffb02a'; ctx.shadowBlur = heat ? 20 : 18;
  ctx.beginPath(); ctx.ellipse(0, 0, ringR, ringR * 0.46, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.78)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, ringR * 0.68, ringR * 0.32, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = heat ? '#ffd91f' : '#ffe45e'; ctx.lineCap = 'round';
  const n = 8, R = (big ? 112 : 80) * scale;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + t * 0.7, r1 = R * 0.68, r2 = R * (i % 2 ? 0.86 : 1);
    ctx.lineWidth = i % 2 ? 4 : 6;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
  }
  ctx.restore();
}
